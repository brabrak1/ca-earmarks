import styles from "./Sparkline.module.css";

const W = 96;
const H = 24;
const GAP = 4;

/**
 * Tiny columns, one per year, scaled to the row's own largest year. The picture is
 * hidden from screen readers; the same numbers are written out in `summary`.
 */
export function Sparkline({
  points,
  summary,
}: {
  points: { label: string; value: number }[];
  /** Text with every value, read by screen readers instead of the picture. */
  summary: string;
}) {
  const max = Math.max(...points.map((p) => p.value), 1);
  const bw = (W - GAP * (points.length - 1)) / points.length;
  return (
    <span className={styles.wrap}>
      <svg className={styles.svg} width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {points.map((p, i) => {
          const x = i * (bw + GAP);
          // Years with nothing get a thin gray baseline, so "none" reads differently from small.
          if (p.value <= 0) {
            return <rect key={p.label} className={styles.zero} x={x} y={H - 2} width={bw} height={2} />;
          }
          const h = Math.max(3, (p.value / max) * H);
          return (
            <rect key={p.label} className={styles.bar} x={x} y={H - h} width={bw} height={h} rx={1}>
              <title>{p.label}</title>
            </rect>
          );
        })}
      </svg>
      <span className="visually-hidden">{summary}</span>
    </span>
  );
}
