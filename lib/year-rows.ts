import type { Earmark } from "./data";
import { byYear } from "./stats";
import { FEDERAL_YEARS, STATE_YEARS } from "./years";

type YearValue = { amount: number; count: number };

/** One year of a by-year chart. null means the source has no data for that year, not $0. */
export type YearRow = { year: number; state: YearValue | null; federal: YearValue | null };

/**
 * State and federal dollars side by side, oldest year first: Budget Act year for
 * state projects, fiscal year for federal ones. Covers every year either has data for.
 */
export function yearRows(list: Earmark[]): YearRow[] {
  const pick = (source: Earmark["source"], years: number[]) =>
    new Map(
      byYear(
        list.filter((p) => p.source === source),
        years,
      ).map(({ year, amount, count }) => [year, { amount, count }]),
    );
  const state = pick("state", STATE_YEARS);
  const federal = pick("federal", FEDERAL_YEARS);
  return [...new Set([...STATE_YEARS, ...FEDERAL_YEARS])]
    .sort((a, b) => a - b)
    .map((year) => ({
      year,
      state: state.get(year) ?? null,
      federal: federal.get(year) ?? null,
    }));
}

/** The same for federal earmarks alone, from the first fiscal year with data. */
export function federalYearRows(list: Earmark[]): YearRow[] {
  return yearRows(list).filter((r) => r.federal);
}
