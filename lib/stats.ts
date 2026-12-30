import {
  CHAMBERS,
  districts,
  earmarks,
  population,
  type ChamberKey,
  type District,
  type Earmark,
  type FederalMember,
} from "./data";
import { recipientType, type RecipientType } from "./recipient-types";

export function total(list: { amount: number }[]): number {
  return list.reduce((s, p) => s + p.amount, 0);
}

// Kept in lib/format.ts so client components can use it without the data.
export { formatDollars } from "./format";

/** Sum of amounts per year, oldest first, with years that had none filled in as 0. */
export function byYear(list: Earmark[], years: number[]): { year: number; amount: number; count: number }[] {
  return years.map((year) => {
    const rows = list.filter((p) => p.year === year);
    return { year, amount: total(rows), count: rows.length };
  });
}

/** Projects placed at an address or in a named city, town or neighborhood. */
export function isPlaced(p: Earmark): boolean {
  return p.level === "place" || p.level === "point";
}

/**
 * A project that names several places lists each place's districts, so its shares
 * can add up to more than 1. Scaling them back to 1 keeps the project's dollars whole.
 */
export function splitScale(shares: [string, number][]): number {
  const sum = shares.reduce((s, [, x]) => s + x, 0);
  return sum > 1 ? 1 / sum : 1;
}

/**
 * Dollars a district gets from projects placed in it. A project in a city split
 * between districts counts toward each by the share of the city's residents in it,
 * so the shares of one project add up to its amount. County-wide and unplaced
 * projects aren't counted.
 */
export type DistrictTotal = {
  district: District;
  amount: number;
  count: number;
  stateAmount: number;
  federalAmount: number;
  /** Residents (ACS 5-year estimate), or null if there's no estimate. */
  population: number | null;
  /** `amount` divided by `population`, or null without a population. */
  perResident: number | null;
};

/** Dollars per resident, or null when the population is missing or zero. */
export function perResident(amount: number, residents: number | null | undefined): number | null {
  return residents && residents > 0 ? amount / residents : null;
}

function districtTotals(chamber: ChamberKey): DistrictTotal[] {
  const acc = new Map<string, DistrictTotal>();
  for (const d of districts) {
    if (d.chamber === chamber) {
      acc.set(d.id, {
        district: d,
        amount: 0,
        count: 0,
        stateAmount: 0,
        federalAmount: 0,
        population: population[d.id] ?? null,
        perResident: null,
      });
    }
  }
  for (const p of earmarks) {
    if (!isPlaced(p)) continue;
    const shares = p.districts[chamber] ?? [];
    const scale = splitScale(shares);
    for (const [id, share] of shares) {
      const t = acc.get(id);
      if (!t) continue;
      const dollars = p.amount * share * scale;
      t.amount += dollars;
      t.count += 1;
      if (p.source === "state") t.stateAmount += dollars;
      else t.federalAmount += dollars;
    }
  }
  for (const t of acc.values()) t.perResident = perResident(t.amount, t.population);
  return [...acc.values()].sort((a, b) => b.amount - a.amount);
}

export const totalsByChamber: Record<ChamberKey, DistrictTotal[]> = Object.fromEntries(
  CHAMBERS.map((c) => [c, districtTotals(c)]),
) as Record<ChamberKey, DistrictTotal[]>;

export function districtRank(id: string): { rank: number; of: number; total: DistrictTotal } | null {
  const chamber = id.split("-")[0] as ChamberKey;
  const list = totalsByChamber[chamber];
  const i = list?.findIndex((t) => t.district.id === id) ?? -1;
  if (i < 0) return null;
  return { rank: i + 1, of: list.length, total: list[i] };
}

/**
 * Every project placed in a district, with the district's share of it: the share of
 * the place's residents who live there, scaled so a project naming several places
 * still adds up to its amount. The same weights as the district totals.
 */
export function placedInDistrict(id: string): { project: Earmark; share: number }[] {
  const chamber = id.split("-")[0] as ChamberKey;
  const out: { project: Earmark; share: number }[] = [];
  for (const p of earmarks) {
    if (!isPlaced(p)) continue;
    const shares = p.districts[chamber] ?? [];
    const hit = shares.find(([d]) => d === id);
    if (hit) out.push({ project: p, share: hit[1] * splitScale(shares) });
  }
  return out;
}

export type DistrictBreakdown = {
  /** Share-weighted dollars per year: Budget Act year for state, fiscal year for federal. */
  years: { year: number; state: number; federal: number }[];
  /** The five recipients with the most share-weighted dollars here. */
  recipients: { name: string; amount: number }[];
};

/** A district's share-weighted dollars by year and its top recipients, for the compare view. */
export function districtBreakdown(id: string, years: number[], top = 5): DistrictBreakdown {
  const byYearMap = new Map(years.map((y) => [y, { year: y, state: 0, federal: 0 }]));
  const recipients = new Map<string, { name: string; amount: number }>();
  for (const { project: p, share } of placedInDistrict(id)) {
    const dollars = p.amount * share;
    const y = byYearMap.get(p.year);
    if (y) y[p.source] += dollars;
    const name = p.recipient ? p.recipient.replace(/[.,;:\s]+$/g, "") : "No recipient named";
    const key = p.recipient ? recipientKey(p.recipient) : "";
    const r = recipients.get(key) ?? { name, amount: 0 };
    r.amount += dollars;
    recipients.set(key, r);
  }
  return {
    years: [...byYearMap.values()],
    recipients: [...recipients.values()].sort((a, b) => b.amount - a.amount).slice(0, top),
  };
}

/** A district's share-weighted dollars by kind of recipient, largest first, unknowns last. */
export function districtRecipientTypes(
  id: string,
): { type: RecipientType; amount: number; count: number }[] {
  const acc = new Map<RecipientType, { type: RecipientType; amount: number; count: number }>();
  for (const { project: p, share } of placedInDistrict(id)) {
    const type = recipientType(p.recipient);
    const t = acc.get(type) ?? { type, amount: 0, count: 0 };
    t.amount += p.amount * share;
    t.count += 1;
    acc.set(type, t);
  }
  const last = (t: RecipientType) => (t === "none" ? 2 : t === "other" ? 1 : 0);
  return [...acc.values()].sort((a, b) => last(a.type) - last(b.type) || b.amount - a.amount);
}

/** The middle value; with an even count, halfway between the two middle ones. */
export function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** The median district of each type, by share-weighted dollars and by dollars per resident. */
export const chamberMedians = Object.fromEntries(
  CHAMBERS.map((c) => [
    c,
    {
      amount: median(totalsByChamber[c].map((t) => t.amount)),
      perResident: median(
        totalsByChamber[c].map((t) => t.perResident).filter((v): v is number => v != null),
      ),
    },
  ]),
) as Record<ChamberKey, { amount: number; perResident: number }>;

/** Federal dollars by appropriations bill, largest first. */
export function byAppropriationsBill(
  list: Earmark[],
): { bill: string; amount: number; count: number }[] {
  const acc = new Map<string, { bill: string; amount: number; count: number }>();
  for (const p of list) {
    if (!p.appropriations) continue;
    const t = acc.get(p.appropriations) ?? { bill: p.appropriations, amount: 0, count: 0 };
    t.amount += p.amount;
    t.count += 1;
    acc.set(p.appropriations, t);
  }
  return [...acc.values()].sort((a, b) => b.amount - a.amount);
}

/** One placed project's share in a district, or null if it isn't there. */
export function shareIn(p: Earmark, id: string): number | null {
  const chamber = id.split("-")[0] as ChamberKey;
  const hit = p.districts[chamber]?.find(([d]) => d === id);
  return hit ? hit[1] : null;
}

export type MemberTotal = {
  member: FederalMember;
  /** Every district the member held when a request was funded, e.g. ["CA-12", "CA-11"]. */
  districtsHeld: string[];
  amount: number;
  count: number;
  /** Dollars of projects the member requested with another member. */
  sharedAmount: number;
  projects: Earmark[];
};

/** House members by the federal dollars they requested. A joint request counts in full for each. */
export const memberTotals: MemberTotal[] = (() => {
  const acc = new Map<string, MemberTotal>();
  for (const p of earmarks) {
    if (p.source !== "federal") continue;
    for (const m of p.requestedBy) {
      let t = acc.get(m.bioguide);
      if (!t) {
        t = { member: m, districtsHeld: [], amount: 0, count: 0, sharedAmount: 0, projects: [] };
        acc.set(m.bioguide, t);
      }
      t.amount += p.amount;
      t.count += 1;
      if (p.requestedBy.length > 1) t.sharedAmount += p.amount;
      if (!t.districtsHeld.includes(m.district)) t.districtsHeld.push(m.district);
      t.projects.push(p);
    }
  }
  return [...acc.values()].sort((a, b) => b.amount - a.amount);
})();

export const memberByBioguide: Record<string, MemberTotal> = Object.fromEntries(
  memberTotals.map((t) => [t.member.bioguide, t]),
);

export type RecipientTotal = {
  name: string;
  amount: number;
  stateAmount: number;
  federalAmount: number;
  count: number;
};

/** Normalizes "City of Fresno" and "the City of Fresno," to one key. */
export function recipientKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/^the\s+/, "")
    .replace(/[.,;:\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const recipientTotals: RecipientTotal[] = (() => {
  const acc = new Map<string, RecipientTotal>();
  for (const p of earmarks) {
    if (!p.recipient) continue;
    const key = recipientKey(p.recipient);
    let t = acc.get(key);
    if (!t) {
      t = { name: p.recipient.replace(/[.,;:\s]+$/g, ""), amount: 0, stateAmount: 0, federalAmount: 0, count: 0 };
      acc.set(key, t);
    }
    t.amount += p.amount;
    t.count += 1;
    if (p.source === "state") t.stateAmount += p.amount;
    else t.federalAmount += p.amount;
  }
  return [...acc.values()].sort((a, b) => b.amount - a.amount);
})();
