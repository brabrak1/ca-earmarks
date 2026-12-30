"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import type { ChamberKey } from "@/lib/data";
import { formatDollars } from "@/lib/format";
import type { DistrictBreakdown, MapDistrict } from "@/lib/map-rows";
import { C, LegendRow, niceMax, SERIES, shortDollars, TICK } from "./chart-parts";
import styles from "./CompareCharts.module.css";

function TipBox({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => typeof p.value === "number");
  const total = rows.reduce((s, p) => s + (p.value as number), 0);
  return (
    <div className={styles.tip}>
      <p className={styles.tipTitle}>{label}</p>
      {rows.map((p) => (
        <p key={String(p.dataKey)} className={styles.tipRow}>
          <span className={styles.tipSwatch} style={{ background: p.color }} aria-hidden="true" />
          {p.name}: {formatDollars(p.value as number)}
        </p>
      ))}
      {rows.length > 1 ? <p className={styles.tipTotal}>Total: {formatDollars(total)}</p> : null}
    </div>
  );
}

/** Recipient names cut to fit beside the bars; the full name is in the tooltip and table. */
function RecipientTick({ x, y, payload }: { x?: number | string; y?: number | string; payload?: { value?: unknown } }) {
  const name = String(payload?.value ?? "");
  const short = name.length > 18 ? `${name.slice(0, 17).trimEnd()}…` : name;
  return (
    <text x={Number(x) - 8} y={Number(y)} dy={4} textAnchor="end" fontSize={12} fill={C.text}>
      <title>{name}</title>
      {short}
    </text>
  );
}

export function CompareCharts({
  chamber,
  districts,
  breakdowns,
  years,
  federalStart,
}: {
  chamber: ChamberKey;
  districts: MapDistrict[];
  breakdowns: Record<string, DistrictBreakdown>;
  years: number[];
  /** First federal fiscal year with data; earlier years are left off House charts. */
  federalStart: number;
}) {
  const house = chamber === "ca";
  const series = house ? SERIES.filter((s) => s.key === "federal") : SERIES;
  // House districts have federal earmarks only, which start in fiscal year
  // `federalStart`: earlier years have no data, which isn't the same as $0.
  const data = districts.map((d) => {
    const b = breakdowns[d.id];
    return { d, b: house ? { ...b, years: b.years.filter((y) => y.year >= federalStart) } : b };
  });
  const cols = { gridTemplateColumns: `repeat(${districts.length}, minmax(0, 1fr))` };

  // Shared axes, so the small multiples compare by height.
  const yearMax = niceMax(
    Math.max(...data.flatMap(({ b }) => b.years.map((y) => (house ? 0 : y.state) + y.federal))),
  );
  const recipientMax = niceMax(
    Math.max(...data.flatMap(({ b }) => b.recipients.map((r) => r.amount)), 0),
  );
  const firstYear = house ? federalStart : years[0];
  const lastYear = years[years.length - 1];

  return (
    <div className={styles.charts}>
      {/* 1. Dollars by year */}
      <section aria-labelledby="cmp-years">
        <div className={styles.chartHead}>
          <h3 id="cmp-years" className={styles.chartTitle}>
            Dollars by year
          </h3>
          {series.length > 1 ? <LegendRow series={series} /> : null}
        </div>
        <p className="small secondary">
          {house
            ? `Federal earmarks by fiscal year, ${firstYear} to ${lastYear}.`
            : `State projects by Budget Act year, ${firstYear} on; federal earmarks by fiscal year, ${federalStart} on.`}{" "}
          Each district&apos;s share of projects placed in it. Same scale in every chart.
        </p>
        <div className={styles.multiples} style={cols}>
          {data.map(({ d, b }) => (
            <figure key={d.id} className={styles.figure}>
              <figcaption className={styles.caption}>{d.label}</figcaption>
              <BarChart
                responsive
                style={{ width: "100%", height: 200 }}
                data={b.years.map((y) => ({ ...y, label: String(y.year) }))}
                margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
                barCategoryGap="16%"
              >
                <CartesianGrid vertical={false} stroke={C.grid} />
                <XAxis
                  dataKey="label"
                  tick={TICK}
                  tickLine={false}
                  axisLine={{ stroke: C.grid }}
                  tickFormatter={(y: string) => `’${y.slice(2)}`}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={[0, yearMax]}
                  allowDataOverflow
                  tick={TICK}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={shortDollars}
                  width={48}
                />
                <Tooltip content={TipBox} cursor={{ fill: C.grid, opacity: 0.5 }} />
                {series.map((s, i) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.name}
                    stackId="a"
                    fill={s.color}
                    stroke={C.surface}
                    strokeWidth={1}
                    radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
              <div className="visually-hidden">
                <table>
                  <caption>Dollars by year in {d.label}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Year</th>
                      {series.map((s) => (
                        <th key={s.key} scope="col">
                          {s.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.years.map((y) => (
                      <tr key={y.year}>
                        <th scope="row">{y.year}</th>
                        {series.map((s) => (
                          <td key={s.key}>{formatDollars(y[s.key])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </figure>
          ))}
        </div>
      </section>

      {/* 2. State vs. federal split */}
      <section aria-labelledby="cmp-split">
        <div className={styles.chartHead}>
          <h3 id="cmp-split" className={styles.chartTitle}>
            State and federal split
          </h3>
          {!house ? <LegendRow series={SERIES} /> : null}
        </div>
        {house ? (
          <p className="small secondary">
            U.S. House districts count federal earmarks only, so every dollar here is federal.
            State budget projects are placed in State Senate and Assembly districts.
          </p>
        ) : (
          <>
            <BarChart
              responsive
              style={{ width: "100%", height: 48 + districts.length * 48 }}
              layout="vertical"
              data={data.map(({ d }) => ({
                label: d.label,
                state: d.stateAmount,
                federal: d.federalAmount,
              }))}
              margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
              barCategoryGap="24%"
            >
              <CartesianGrid horizontal={false} stroke={C.grid} />
              <XAxis
                type="number"
                tick={TICK}
                tickLine={false}
                axisLine={{ stroke: C.grid }}
                tickFormatter={shortDollars}
              />
              <YAxis
                type="category"
                dataKey="label"
                tick={{ ...TICK, fill: C.text }}
                tickLine={false}
                axisLine={false}
                width={64}
              />
              <Tooltip content={TipBox} cursor={{ fill: C.grid, opacity: 0.5 }} />
              {SERIES.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  stackId="a"
                  fill={s.color}
                  stroke={C.surface}
                  strokeWidth={1}
                  radius={i === SERIES.length - 1 ? [0, 4, 4, 0] : 0}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
            <ul className={styles.splitText}>
              {data.map(({ d }) => {
                const pct = d.amount > 0 ? Math.round((d.stateAmount / d.amount) * 100) : 0;
                return (
                  <li key={d.id}>
                    <strong>{d.label}</strong>: {formatDollars(d.stateAmount)} state (
                    {d.amount > 0 ? `${pct}%` : "–"}), {formatDollars(d.federalAmount)} federal (
                    {d.amount > 0 ? `${100 - pct}%` : "–"})
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {/* 3. Top recipients */}
      <section aria-labelledby="cmp-recipients">
        <div className={styles.chartHead}>
          <h3 id="cmp-recipients" className={styles.chartTitle}>
            Top 5 recipients
          </h3>
        </div>
        <p className="small secondary">
          {house ? "Federal earmarks" : "State and federal combined"}, each district&apos;s share.
          Same scale in every chart.
        </p>
        <div className={styles.multiples} style={cols}>
          {data.map(({ d, b }) => (
            <figure key={d.id} className={styles.figure}>
              <figcaption className={styles.caption}>{d.label}</figcaption>
              {b.recipients.length ? (
                <>
                  <BarChart
                    responsive
                    style={{ width: "100%", height: 24 + b.recipients.length * 36 }}
                    layout="vertical"
                    data={b.recipients.map((r) => ({ label: r.name, amount: r.amount }))}
                    margin={{ top: 0, right: 72, bottom: 0, left: 0 }}
                    barCategoryGap="28%"
                  >
                    <XAxis type="number" domain={[0, recipientMax]} hide allowDataOverflow />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={152}
                      tickLine={false}
                      axisLine={false}
                      tick={RecipientTick}
                    />
                    <Tooltip content={TipBox} cursor={{ fill: C.grid, opacity: 0.5 }} />
                    <Bar
                      dataKey="amount"
                      name="Dollars"
                      fill={C.single}
                      radius={[0, 4, 4, 0]}
                      isAnimationActive={false}
                    >
                      <LabelList
                        dataKey="amount"
                        position="right"
                        formatter={(v) => shortDollars(Number(v))}
                        style={{ fontSize: 12, fill: C.text }}
                      />
                    </Bar>
                  </BarChart>
                  <div className="visually-hidden">
                    <table>
                      <caption>Top recipients in {d.label}</caption>
                      <thead>
                        <tr>
                          <th scope="col">Recipient</th>
                          <th scope="col">Dollars</th>
                        </tr>
                      </thead>
                      <tbody>
                        {b.recipients.map((r) => (
                          <tr key={r.name}>
                            <th scope="row">{r.name}</th>
                            <td>{formatDollars(r.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="small secondary">No projects placed here.</p>
              )}
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
