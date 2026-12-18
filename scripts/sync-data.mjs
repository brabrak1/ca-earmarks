// Pulls the earmark data that District Pulse's pipeline builds, and keeps only
// what this site needs. Run with `npm run sync`; a monthly GitHub Action does
// the same and commits any change.
import { writeFile } from "node:fs/promises";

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
  };
}
const slimLegislators = { generated: legislators.generated, members };

await writeFile("data/projects.json", JSON.stringify(projects));
await writeFile("data/districts.json", JSON.stringify(slimDistricts));
await writeFile("data/legislators.json", JSON.stringify(slimLegislators));
console.log(
  `Synced ${projects.state.projects.length} state and ${projects.federal?.projects.length ?? 0} federal projects from ${REPO}@${BRANCH}.`,
);
