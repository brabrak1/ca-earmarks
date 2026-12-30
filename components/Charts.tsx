"use client";

import dynamic from "next/dynamic";
import type { HBar } from "./HorizontalBars";
import type { YearRow } from "@/lib/year-rows";
import styles from "./Charts.module.css";

// Recharts measures the page to draw, so charts load in the browser only. The
// tables beside them (ChartTable) are in the page's HTML.
const loading = () => <div className={`${styles.loading} skeleton`} aria-hidden="true" />;

const YearColumns = dynamic(() => import("./YearColumns").then((m) => m.YearColumns), {
  ssr: false,
  loading,
});
const HorizontalBars = dynamic(() => import("./HorizontalBars").then((m) => m.HorizontalBars), {
  ssr: false,
  loading,
});

/** Holds the chart's height while it loads, so the page doesn't jump. */
export function YearChart({
  rows,
  federalOnly,
  label,
}: {
  rows: YearRow[];
  federalOnly?: boolean;
  label: string;
}) {
  return (
    <div
      className={styles.chart}
      role="group"
      aria-label={label}
      style={{ minHeight: federalOnly ? 280 : 308 }}
    >
      <YearColumns rows={rows} federalOnly={federalOnly} />
    </div>
  );
}

export function BarsChart({
  bars,
  color,
  label,
}: {
  bars: HBar[];
  color?: "single" | "federal";
  label: string;
}) {
  return (
    <div
      className={styles.chart}
      role="group"
      aria-label={label}
      style={{ minHeight: bars.length * 40 }}
    >
      <HorizontalBars bars={bars} color={color} />
    </div>
  );
}
