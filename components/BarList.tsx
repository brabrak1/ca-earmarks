import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./BarList.module.css";

export type Bar = {
  key: string;
  label: string;
  value: number;
  /** Shown to the right of the bar, e.g. "$1.2 million". */
  display: string;
  /** Read out with the row and shown on hover, e.g. "54 projects". */
  detail?: string;
  href?: string;
  /** Shown before the label, e.g. a small portrait. */
  image?: ReactNode;
};

/** One-series horizontal bars, values labeled at the end. */
export function BarList({ bars, label, emptyText = "None" }: { bars: Bar[]; label: string; emptyText?: string }) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  return (
    <ol className={styles.list} aria-label={label}>
      {bars.map((b) => {
        const tip = `${b.label}: ${b.display}${b.detail ? ` · ${b.detail}` : ""}`;
        return (
          <li key={b.key} className={styles.row} title={tip}>
            <span className={b.image ? `${styles.label} ${styles.withImage}` : styles.label}>
              {b.image}
              <span className={styles.labelText}>
                {b.href ? <Link href={b.href}>{b.label}</Link> : b.label}
              </span>
            </span>
            <span className={styles.track} aria-hidden="true">
              {b.value > 0 ? (
                <span className={styles.bar} style={{ width: `${(b.value / max) * 100}%` }} />
              ) : null}
            </span>
            <span className={styles.value}>
              {b.value > 0 ? b.display : <span className={styles.empty}>{emptyText}</span>}
              {b.detail ? <span className="visually-hidden"> · {b.detail}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
