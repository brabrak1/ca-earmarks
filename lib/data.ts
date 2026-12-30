/**
 * The earmark data, as District Pulse's pipeline builds it (see scripts/sync-data.mjs).
 * State: every project the California Budget Acts fund by name. Federal: California's
 * Community Project Funding (House earmarks) enacted into law.
 */
import projectsRaw from "@/data/projects.json";
import districtsRaw from "@/data/districts.json";
import legislatorsRaw from "@/data/legislators.json";
import populationRaw from "@/data/population.json";

export type ChamberKey = "sd" | "ad" | "ca";
export const CHAMBERS: ChamberKey[] = ["sd", "ad", "ca"];
export const CHAMBER_LABEL: Record<ChamberKey, string> = {
  sd: "State Senate",
  ad: "State Assembly",
  ca: "U.S. House",
};

export type ProjectPlace = { name: string; kind: string };
type Shares = [string, number][];

export type StateProject = {
  id: string;
  year: number;
  amount: number;
  text: string;
  recipient: string | null;
  agency: string | null;
  act: string;
  where: string;
  bill: string;
  billDate: string;
  url: string;
  places: ProjectPlace[];
  level: "place" | "county" | null;
  districts: { sd: Shares; ad: Shares };
};

export type FederalMember = { name: string; bioguide: string; district: string };

export type FederalProject = {
  id: string;
  fy: number;
  amount: number;
  project: string;
  recipient: string | null;
  agency: string | null;
  account: string | null;
  bill: string;
  law: string;
  url: string;
  members: FederalMember[];
  senators: string | null;
  memberUrl: string | null;
  places: ProjectPlace[];
  level: "point" | "place" | "county" | null;
  districts: { ca: Shares; sd: Shares; ad: Shares };
};

type ProjectsFile = {
  generated: string;
  state: { source: string; firstYear: number; lastYear: number; asOf: string; projects: StateProject[] };
  federal: {
    source: string;
    years: number[];
    notes: { fy: number; text: string }[];
    laws: Record<string, string>;
    asOf: string;
    projects: FederalProject[];
  };
};

export type District = {
  id: string;
  chamber: ChamberKey;
  number: number;
  label: string;
  name: string;
  counties: { name: string; areaShare: number }[];
};

export type Member = {
  name: string | null;
  party: string | null;
  website: string | null;
  status: "serving" | "elect" | "vacant";
  statusText: string | null;
  bioguide: string | null;
  /** The official portrait's original URL; the site shows the copy in public/portraits/. */
  photo: string | null;
};

export const data = projectsRaw as unknown as ProjectsFile;
export const stateProjects = data.state.projects;
export const federalProjects = data.federal.projects;

export const districts = (districtsRaw as unknown as { districts: District[] }).districts;
/** Residents per district, ACS 5-year estimates (see scripts/sync-data.mjs). */
export const population = populationRaw as Record<string, number>;
export const districtById: Record<string, District> = Object.fromEntries(
  districts.map((d) => [d.id, d]),
);
export const members = (legislatorsRaw as unknown as { members: Record<string, Member> }).members;

export const TITLE: Record<ChamberKey, string> = {
  sd: "Senator",
  ad: "Assemblymember",
  ca: "Rep.",
};

/**
 * One row per project, state and federal alike, for rankings and the explorer.
 * ``year`` is the Budget Act year for state projects and the federal fiscal year
 * for federal ones.
 */
export type Earmark = {
  id: string;
  source: "state" | "federal";
  year: number;
  amount: number;
  title: string;
  recipient: string | null;
  place: string | null;
  level: "point" | "place" | "county" | null;
  requestedBy: FederalMember[];
  /** Federal only: the appropriations bill, e.g. "Transportation and Housing". */
  appropriations: string | null;
  bill: string;
  url: string;
  districts: Partial<Record<ChamberKey, Shares>>;
};

/** The bill's words for a state project, without the leading amount. */
export function projectWords(text: string): string {
  const t = text.replace(/^\$[\d,]+\s+/, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export const earmarks: Earmark[] = [
  ...stateProjects.map(
    (p): Earmark => ({
      id: p.id,
      source: "state",
      year: p.year,
      amount: p.amount,
      title: projectWords(p.text),
      recipient: p.recipient,
      place: p.places[0]?.name ?? null,
      level: p.level,
      requestedBy: [],
      appropriations: null,
      bill: `${p.bill}, ${p.where}`,
      url: p.url,
      districts: p.districts,
    }),
  ),
  ...federalProjects.map(
    (p): Earmark => ({
      id: p.id,
      source: "federal",
      year: p.fy,
      amount: p.amount,
      title: p.project,
      recipient: p.recipient,
      place: p.places[0]?.name ?? null,
      level: p.level,
      requestedBy: p.members,
      appropriations: p.bill,
      bill: `${p.bill} (${p.law})`,
      url: p.url,
      districts: p.districts,
    }),
  ),
];
