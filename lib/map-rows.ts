/**
 * What the districts map needs for each district, built on the server from the
 * share-weighted totals in lib/stats.ts and passed to the client components.
 */
import { CHAMBERS, members, TITLE, type ChamberKey } from "./data";
import { totalsByChamber } from "./stats";

export type MapDistrict = {
  id: string;
  label: string;
  name: string;
  /** "Assemblymember Jessica M. Caloza", "Rep.-elect Scott Wiener", "Vacant", or null. */
  member: string | null;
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

export const mapDistricts: Record<ChamberKey, MapDistrict[]> = Object.fromEntries(
  CHAMBERS.map((c) => [
    c,
    totalsByChamber[c].map(
      (t): MapDistrict => ({
        id: t.district.id,
        label: t.district.label,
        name: t.district.name,
        member: memberLine(t.district.id, c),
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
