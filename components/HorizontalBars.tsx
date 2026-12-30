"use client";

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { C } from "./chart-parts";
import styles from "./CompareCharts.module.css";

export type HBar = {
  label: string;
  value: number;
  /** The value in words, at the end of the bar: "$1.2 million". */
  display: string;
  /** Added in the tooltip: "43 projects". */
  detail?: string;
  /** Gray, for the bar the others are measured against. */
  muted?: boolean;
};

const LINE = 20;

/** Splits a label into lines of about LINE characters, at spaces. */
function lines(label: string): string[] {
  const out: string[] = [];
  for (const word of label.split(" ")) {
    const last = out[out.length - 1];
    if (last && `${last} ${word}`.length <= LINE) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out;
}

function LabelTick({ x, y, payload }: { x?: number | string; y?: number | string; payload?: { value?: unknown } }) {
  const parts = lines(String(payload?.value ?? ""));
  return (
    <text x={Number(x) - 8} y={Number(y)} textAnchor="end" fontSize={12} fill={C.text}>
      {parts.map((part, i) => (
        <tspan key={i} x={Number(x) - 8} dy={i === 0 ? 4 - (parts.length - 1) * 8 : 16}>
          {part}
        </tspan>
      ))}
    </text>
  );
}

function Tip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  const bar = payload?.[0]?.payload as HBar | undefined;
  if (!active || !bar) return null;
  return (
    <div className={styles.tip}>
      <p className={styles.tipTitle}>{bar.label}</p>
      <p className={styles.tipRow}>
        {bar.display}
        {bar.detail ? ` · ${bar.detail}` : ""}
      </p>
    </div>
  );
}

/** One series of labeled horizontal bars, in one color. */
export function HorizontalBars({ bars, color = "single" }: { bars: HBar[]; color?: "single" | "federal" }) {
  return (
    <BarChart
      responsive
      style={{ width: "100%", height: bars.length * 40 }}
      layout="vertical"
      // Non-breaking spaces keep "$49.3 million" on one line beside its bar.
      data={bars.map((b) => ({ ...b, end: b.display.replace(/ /g, "\u00a0") }))}
      margin={{ top: 0, right: 88, bottom: 0, left: 0 }}
      barCategoryGap="28%"
    >
      <XAxis type="number" domain={[0, "dataMax"]} hide />
      <YAxis
        type="category"
        dataKey="label"
        width={136}
        interval={0}
        tickLine={false}
        axisLine={false}
        tick={LabelTick}
      />
      <Tooltip content={Tip} cursor={{ fill: C.grid, opacity: 0.5 }} />
      <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false}>
        {bars.map((b) => (
          <Cell key={b.label} fill={b.muted ? C.muted : C[color]} />
        ))}
        <LabelList dataKey="end" position="right" style={{ fontSize: 12, fill: C.text }} />
      </Bar>
    </BarChart>
  );
}
