"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { countProjects, formatDollars } from "@/lib/format";
import type { YearRow } from "@/lib/year-rows";
import { C, LegendRow, niceTicks, SERIES, shortDollars, TICK } from "./chart-parts";
import styles from "./CompareCharts.module.css";

type Point = { label: string; state: number | null; federal: number | null; row: YearRow };

/** Project dollars by year: state and federal columns side by side, or federal alone. */
export function YearColumns({ rows, federalOnly }: { rows: YearRow[]; federalOnly?: boolean }) {
  const series = federalOnly ? SERIES.filter((s) => s.key === "federal") : SERIES;

  const ticks = niceTicks(
    Math.max(...rows.flatMap((r) => series.map((s) => r[s.key]?.amount ?? 0))),
  );

  function Tip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
    const row = (payload?.[0]?.payload as Point | undefined)?.row;
    if (!active || !row) return null;
    return (
      <div className={styles.tip}>
        <p className={styles.tipTitle}>{federalOnly ? `Fiscal year ${row.year}` : row.year}</p>
        {series.map((s) => {
          const v = row[s.key];
          return (
            <p key={s.key} className={styles.tipRow}>
              <span className={styles.tipSwatch} style={{ background: s.color }} aria-hidden="true" />
              {s.name}: {v ? `${formatDollars(v.amount)} · ${countProjects(v.count)}` : "no data"}
            </p>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {series.length > 1 ? <LegendRow series={series} /> : null}
      <BarChart
        responsive
        style={{ width: "100%", height: 280 }}
        data={rows.map(
          (row): Point => ({
            label: String(row.year),
            state: row.state?.amount ?? null,
            federal: row.federal?.amount ?? null,
            row,
          }),
        )}
        margin={{ top: 16, right: 0, bottom: 0, left: 0 }}
        barCategoryGap="20%"
        barGap={2}
      >
        <CartesianGrid vertical={false} stroke={C.grid} />
        <XAxis
          dataKey="label"
          tick={TICK}
          tickLine={false}
          axisLine={{ stroke: C.grid }}
          tickFormatter={(y: string) => (federalOnly ? `FY ’${y.slice(2)}` : `’${y.slice(2)}`)}
          interval="preserveStartEnd"
        />
        <YAxis
          ticks={ticks}
          domain={[0, ticks[ticks.length - 1] || 1]}
          tick={TICK}
          tickLine={false}
          axisLine={false}
          tickFormatter={shortDollars}
          width={56}
        />
        <Tooltip content={Tip} cursor={{ fill: C.grid, opacity: 0.5 }} />
        {series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.name}
            fill={s.color}
            maxBarSize={48}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </>
  );
}
