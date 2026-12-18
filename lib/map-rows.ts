/**
 * What the districts map needs for each district, built on the server from the
 * share-weighted totals in lib/stats.ts and passed to the client components.
 */
import { CHAMBERS, members, TITLE, type ChamberKey } from "./data";
import { districtBreakdown, totalsByChamber, type DistrictBreakdown } from "./stats";
import { FEDERAL_YEARS, STATE_YEARS } from "./years";

export type MapDistrict = {
  id: string;
  label: string;
  name: string;
  /** "Assemblymember Jessica M. Caloza (D)", "Rep.-elect Scott Wiener (D)", "Vacant", or null. */
  member: string | null;
  /** The member's name alone, for the portrait's alt text and initials. */
  memberName: string | null;
  /** "Assemblymember", "Rep.-elect". */
  memberTitle: string | null;
  party: string | null;
  /** Portrait key: seat ID for state legislators, Bioguide ID for the House. */
  personKey: string | null;
  amount: number;
  stateAmount: number;
  federalAmount: number;
  count: number;
  population: number | null;
  perResident: number | null;
};

function memberLine(id: string, chamber: ChamberKey): string | null {
  const m = members[id];
  if (!m) return null;
  if (m.status === "vacant" || !m.name) return "Vacant";
  const title = m.status === "elect" ? `${TITLE[chamber]}-elect` : TITLE[chamber];
  const party = m.party ? ` (${m.party[0]})` : "";
  return `${title} ${m.name}${party}`;
}

function person(id: string, chamber: ChamberKey) {
  const m = members[id];
  const serving = m && m.status !== "vacant" && m.name;
  return {
    memberName: serving ? m.name : null,
    memberTitle: serving ? (m.status === "elect" ? `${TITLE[chamber]}-elect` : TITLE[chamber]) : null,
    party: serving ? m.party : null,
    personKey: serving ? (chamber === "ca" ? m.bioguide : id) : null,
  };
}

/** Every year either source covers, oldest first. */
export const COMPARE_YEARS = (() => {
  const first = Math.min(STATE_YEARS[0], FEDERAL_YEARS[0]);
  const last = Math.max(STATE_YEARS[STATE_YEARS.length - 1], FEDERAL_YEARS[FEDERAL_YEARS.length - 1]);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
})();

export type { DistrictBreakdown };

/** By-year dollars and top recipients for every district, for the compare view. */
export const breakdowns: Record<string, DistrictBreakdown> = Object.fromEntries(
  CHAMBERS.flatMap((c) =>
    totalsByChamber[c].map((t) => [t.district.id, districtBreakdown(t.district.id, COMPARE_YEARS)]),
  ),
);

export const mapDistricts: Record<ChamberKey, MapDistrict[]> = Object.fromEntries(
  CHAMBERS.map((c) => [
    c,
    totalsByChamber[c].map(
      (t): MapDistrict => ({
        id: t.district.id,
        label: t.district.label,
        name: t.district.name,
        member: memberLine(t.district.id, c),
        ...person(t.district.id, c),
        amount: t.amount,
        stateAmount: t.stateAmount,
        federalAmount: t.federalAmount,
        count: t.count,
        population: t.population,
        perResident: t.perResident,
      }),
    ),
  ]),
) as Record<ChamberKey, MapDistrict[]>;
