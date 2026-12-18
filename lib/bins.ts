/**
 * Map shading classes. No data imports, so client components can use it.
 */

/** Rounds to two significant figures so legend ranges read cleanly. */
export function roundBreak(x: number): number {
  return Number(x.toPrecision(2));
}

/**
 * Quantile breaks that split the values above zero into `bins` groups of about the
 * same size: returns `bins - 1` rising thresholds. Zero and missing values are left
 * out; they get their own "none" class.
 */
export function quantileBreaks(values: (number | null)[], bins = 5): number[] {
  const v = values.filter((x): x is number => x != null && x > 0).sort((a, b) => a - b);
  if (v.length < bins) return [];
  const out: number[] = [];
  for (let i = 1; i < bins; i++) {
    const b = roundBreak(v[Math.floor((i / bins) * v.length)]);
    if (!out.length || b > out[out.length - 1]) out.push(b);
  }
  return out;
}

/** The class of a value: -1 for none (zero or missing), else 0 to breaks.length. */
export function binOf(value: number | null, breaks: number[]): number {
  if (value == null || value <= 0) return -1;
  const i = breaks.findIndex((b) => value < b);
  return i < 0 ? breaks.length : i;
}
