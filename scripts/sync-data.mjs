// Pulls the earmark data that District Pulse's pipeline builds, and keeps only
// what this site needs. Run with `npm run sync`; a monthly GitHub Action does
// the same and commits any change.
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import sharp from "sharp";

const REPO = process.env.SOURCE_REPO ?? "brabrak1/DistrictPulse";
const BRANCH = process.env.SOURCE_BRANCH ?? "main";
const base = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/web/`;

async function get(path) {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

const [projects, districts, legislators] = await Promise.all([
  get("data/projects.json"),
  get("public/data/districts.json"),
  get("public/data/legislators.json"),
]);

const slimDistricts = {
  generated: districts.generated,
  districts: districts.districts.map((d) => ({
    id: d.id,
    chamber: d.chamber,
    number: d.number,
    label: d.label,
    name: d.name,
    counties: d.counties.map((c) => ({ name: c.name, areaShare: c.areaShare })),
  })),
};

const members = {};
for (const [id, m] of Object.entries(legislators.members)) {
  members[id] = {
    name: m.name,
    party: m.party,
    website: m.website,
    status: m.status,
    statusText: m.statusText ?? null,
    bioguide: m.bioguide ?? null,
    photo: m.photo ?? null,
  };
}
const slimLegislators = { generated: legislators.generated, members };

await writeFile("data/projects.json", JSON.stringify(projects));
await writeFile("data/districts.json", JSON.stringify(slimDistricts));
await writeFile("data/legislators.json", JSON.stringify(slimLegislators));
console.log(
  `Synced ${projects.state.projects.length} state and ${projects.federal?.projects.length ?? 0} federal projects from ${REPO}@${BRANCH}.`,
);

// ---------- Portraits ----------
// Downloaded and resized to 160x160 WebP in public/portraits/ so the site never
// hot-links. State legislators are keyed by seat ("ad-12"), House members by
// Bioguide ID. A portrait that fails to download is left out, and the site shows
// initials instead.

const PORTRAIT_DIR = "public/portraits";
const MANIFEST = "data/portraits.json";
const SIZE = 160;
const usImages = (bioguide) =>
  `https://unitedstates.github.io/images/congress/225x275/${bioguide}.jpg`;

/** key -> list of URLs to try in order. */
const wanted = new Map();
for (const [id, m] of Object.entries(members)) {
  if (id.startsWith("ca-")) {
    if (m.bioguide) wanted.set(m.bioguide, [usImages(m.bioguide), m.photo].filter(Boolean));
  } else if (m.photo) {
    wanted.set(id, [m.photo]);
  }
}
for (const p of projects.federal?.projects ?? []) {
  for (const r of p.members ?? []) {
    if (r.bioguide && !wanted.has(r.bioguide)) wanted.set(r.bioguide, [usImages(r.bioguide)]);
  }
}

const previous = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, "utf8")).portraits : {};
await mkdir(PORTRAIT_DIR, { recursive: true });

async function portrait(key, urls) {
  const file = `${PORTRAIT_DIR}/${key}.webp`;
  const old = previous[key];
  if (old && urls.includes(old.source) && existsSync(file)) return [key, old];
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "ca-earmarks-sync" } });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      await sharp(buf)
        .resize(SIZE, SIZE, { fit: "cover", position: "north" })
        .webp({ quality: 80 })
        .toFile(file);
      return [key, { file: `/portraits/${key}.webp`, source: url }];
    } catch {
      // Try the next URL; with none left the site falls back to initials.
    }
  }
  return null;
}

const keys = [...wanted.keys()].sort();
const results = [];
for (let i = 0; i < keys.length; i += 8) {
  results.push(...(await Promise.all(keys.slice(i, i + 8).map((k) => portrait(k, wanted.get(k))))));
}
const portraits = Object.fromEntries(results.filter(Boolean));

// Remove files for people no longer listed.
for (const f of await readdir(PORTRAIT_DIR)) {
  if (!portraits[f.replace(/\.webp$/, "")]) await rm(`${PORTRAIT_DIR}/${f}`);
}
await writeFile(
  MANIFEST,
  JSON.stringify({ generated: legislators.generated, portraits }, null, 1),
);
const missing = keys.filter((k) => !portraits[k]);
console.log(
  `Portraits: ${Object.keys(portraits).length} of ${keys.length}` +
    (missing.length ? `; none for ${missing.join(", ")}` : "") +
    ".",
);
