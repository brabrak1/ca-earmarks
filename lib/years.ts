import { data } from "./data";

function range(a: number, b: number): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

export const STATE_YEARS = range(data.state.firstYear, data.state.lastYear);
export const FEDERAL_YEARS = range(
  Math.min(...data.federal.years),
  Math.max(...data.federal.years),
);
