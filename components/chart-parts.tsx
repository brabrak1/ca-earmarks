/** Colors, axis formats and the legend every chart shares. */
import styles from "./CompareCharts.module.css";

// Mirrors styles/tokens.css (Recharts needs literal values). State and federal were
// checked with the dataviz palette validator: colorblind-safe, 3:1 or better on white.
export const C = {
  state: "#1f5fcc",
  federal: "#b85c00",
  // One series that is neither state nor federal alone: the darkest-but-one money green.
  single: "#2f8a50",
  // The median district, beside a district in the single color. Always labeled.
  muted: "#9aa1ad",
  grid: "#e3e5e9",
  text: "#16191f",
  textSecondary: "#4a505c",
  surface: "#ffffff",
};

export const SERIES = [
  { key: "state", name: "State budget", color: C.state },
  { key: "federal", name: "Federal earmarks", color: C.federal },
] as const;

export const TICK = { fontSize: 12, fill: C.textSecondary };

/** "$12M", "$850K", "$0" for axis ticks. */
export function shortDollars(n: number): string {
  if (n >= 1e9) return `$${+(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${Math.round(n)}`;
}

/** A rounded axis top a little above the largest value, shared by every small multiple. */
export function niceMax(n: number): number {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  return (steps.find((s) => s * p >= n) ?? 10) * p;
}

/** Round axis steps from $0 to just past the largest value: 0, 500M, 1B, 1.5B... */
export function niceTicks(max: number): number[] {
  if (max <= 0) return [0];
  const p = 10 ** Math.floor(Math.log10(max / 4));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * p).find((s) => s * 5 >= max) ?? 10 * p;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export function LegendRow({ series }: { series: readonly { key: string; name: string; color: string }[] }) {
  return (
    <ul className={styles.legend}>
      {series.map((s) => (
        <li key={s.key}>
          <span className={styles.swatch} style={{ background: s.color }} aria-hidden="true" />
          {s.name}
        </li>
      ))}
    </ul>
  );
}
