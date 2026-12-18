"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { binOf, quantileBreaks } from "@/lib/bins";
import type { ChamberKey } from "@/lib/data";
import { formatDollars, formatPerResident } from "@/lib/format";
import type { MapDistrict } from "@/lib/map-rows";
import { EarmarkMap, MAP_COLORS, type MapPoint } from "./EarmarkMap";
import { Segmented } from "./Segmented";
import styles from "./DistrictsExplorer.module.css";

const CHAMBER_OPTIONS: { key: ChamberKey; label: string }[] = [
  { key: "sd", label: "State Senate" },
  { key: "ad", label: "State Assembly" },
  { key: "ca", label: "U.S. House" },
];
const CHAMBER_LABEL = Object.fromEntries(CHAMBER_OPTIONS.map((o) => [o.key, o.label])) as Record<
  ChamberKey,
  string
>;

type Measure = "perResident" | "total";
const MEASURE_OPTIONS: { key: Measure; label: string }[] = [
  { key: "perResident", label: "Dollars per resident" },
  { key: "total", label: "Total dollars" },
];
const MEASURE_TEXT: Record<Measure, string> = {
  perResident: "project dollars per resident",
  total: "total project dollars",
};

const BINS = 5;

function valueOf(d: MapDistrict, m: Measure): number | null {
  return m === "total" ? d.amount : d.perResident;
}

function format(v: number, m: Measure): string {
  return m === "total" ? formatDollars(v) : formatPerResident(v);
}

/** Legend text for each class, e.g. "Under $12", "$12 to $25", "$80 and up". */
function binLabels(breaks: number[], m: Measure): string[] {
  if (!breaks.length) return ["Any amount"];
  const f = (x: number) => format(x, m);
  return [
    `Under ${f(breaks[0])}`,
    ...breaks.slice(1).map((b, i) => `${f(breaks[i])} to ${f(b)}`),
    `${f(breaks[breaks.length - 1])} and up`,
  ];
}

/** The figures shown in the hover label and the chosen-district panel. */
function Facts({
  d,
  rank,
  of,
  measure,
}: {
  d: MapDistrict;
  rank: number | undefined;
  of: number;
  measure: Measure;
}) {
  return (
    <>
      <p className={styles.factsTitle}>
        {d.name} ({d.label})
      </p>
      {d.member ? <p className={styles.factsMember}>{d.member}</p> : null}
      <dl className={styles.facts}>
        <div>
          <dt>Total</dt>
          <dd>
            {formatDollars(d.amount)}, {d.count} {d.count === 1 ? "project" : "projects"}
          </dd>
        </div>
        <div>
          <dt>Per resident</dt>
          <dd>{d.perResident != null ? formatPerResident(d.perResident) : "No population estimate"}</dd>
        </div>
        <div>
          <dt>Rank</dt>
          <dd>
            {rank ? `${rank} of ${of}` : "Not ranked"} by {MEASURE_TEXT[measure]}
          </dd>
        </div>
      </dl>
    </>
  );
}

export function DistrictsExplorer({
  rows,
  tables,
  source,
}: {
  rows: Record<ChamberKey, MapDistrict[]>;
  /** The ranking table for each chamber, rendered on the server. */
  tables: Record<ChamberKey, ReactNode>;
  /** Sources and as-of dates, shown under the legend. */
  source: ReactNode;
}) {
  const [chamber, setChamberState] = useState<ChamberKey>("ad");
  const [measure, setMeasure] = useState<Measure>("perResident");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const pointRef = useRef<MapPoint | null>(null);

  const setChamber = (c: ChamberKey) => {
    setChamberState(c);
    setChosenId(null);
    setHoverId(null);
  };

  const list = rows[chamber];
  const byId = useMemo(() => new Map(list.map((d) => [d.id, d])), [list]);
  const breaks = useMemo(
    () => quantileBreaks(list.map((d) => valueOf(d, measure)), BINS),
    [list, measure],
  );
  const bins = useMemo(
    () => Object.fromEntries(list.map((d) => [d.id, binOf(valueOf(d, measure), breaks)])),
    [list, measure, breaks],
  );
  // Rank 1 is the most dollars (or dollars per resident). Districts without a
  // population have no per-resident rank.
  const ranks = useMemo(() => {
    const ranked = list
      .filter((d) => valueOf(d, measure) != null)
      .sort((a, b) => valueOf(b, measure)! - valueOf(a, measure)!);
    return new Map(ranked.map((d, i) => [d.id, i + 1]));
  }, [list, measure]);
  const labels = binLabels(breaks, measure);

  const hovered = hoverId ? byId.get(hoverId) : undefined;
  const chosen = chosenId ? byId.get(chosenId) : undefined;
  const outlined = useMemo(() => (chosenId ? [chosenId] : []), [chosenId]);

  // Keep the hover label inside the map, to the right of the pointer where it fits.
  function placeTip() {
    const tip = tipRef.current;
    const p = pointRef.current;
    if (!tip || !p) return;
    const box = tip.parentElement!.getBoundingClientRect();
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const x = p.x + 16 + w > box.width ? p.x - 16 - w : p.x + 16;
    const y = Math.min(Math.max(p.y - h / 2, 8), box.height - h - 8);
    tip.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`;
  }
  useLayoutEffect(placeTip, [hoverId, measure]);

  return (
    <>
      <section className={`card ${styles.mapCard}`} aria-labelledby="map-heading">
        <h2 id="map-heading" className="section-heading">
          {CHAMBER_LABEL[chamber]} districts by {MEASURE_TEXT[measure]}
        </h2>
        <div className={styles.controls}>
          <div>
            <span className="label" aria-hidden="true">
              Districts
            </span>
            <Segmented
              label="Districts"
              options={CHAMBER_OPTIONS}
              value={chamber}
              onChange={setChamber}
            />
          </div>
          <div>
            <span className="label" aria-hidden="true">
              Shade by
            </span>
            <Segmented
              label="Shade by"
              options={MEASURE_OPTIONS}
              value={measure}
              onChange={setMeasure}
            />
          </div>
        </div>

        <div className={styles.mapWrap}>
          <EarmarkMap
            chamber={chamber}
            bins={bins}
            outlined={outlined}
            label={`Map of California ${CHAMBER_LABEL[chamber]} districts shaded by ${MEASURE_TEXT[measure]}. The ranking table below has the same figures.`}
            onHover={(id, point) => {
              pointRef.current = point;
              setHoverId(id);
              placeTip();
            }}
            onSelect={(id) => setChosenId((cur) => (cur === id ? null : id))}
          />
          {hovered ? (
            // The same figures are in the table, so the hover label is hidden from screen readers.
            <div ref={tipRef} className={styles.tip} aria-hidden="true">
              <Facts d={hovered} rank={ranks.get(hovered.id)} of={list.length} measure={measure} />
              <p className={styles.tipHint}>Click for details and a link to the district</p>
            </div>
          ) : null}
        </div>

        <div className={styles.chosen} aria-live="polite">
          {chosen ? (
            <div className={styles.chosenBox}>
              <div className={styles.chosenFacts}>
                <Facts d={chosen} rank={ranks.get(chosen.id)} of={list.length} measure={measure} />
              </div>
              <div className={styles.chosenActions}>
                <Link href={`/district/${chosen.id}`} className="button">
                  View district
                </Link>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setChosenId(null)}
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <p className="small secondary">
              Hover over a district for its figures, or click or tap one for details and a link
              to its page.
            </p>
          )}
        </div>

        <div className={styles.legend}>
          <p className="label" id="map-legend">
            {MEASURE_TEXT[measure]}, {BINS} groups of about the same number of districts
          </p>
          <ul className={styles.keys} aria-labelledby="map-legend">
            {labels.map((l, i) => (
              <li key={l} className={styles.key}>
                <span
                  className={styles.swatch}
                  style={{ background: MAP_COLORS.money[i] }}
                  aria-hidden="true"
                />
                {l}
              </li>
            ))}
            <li className={styles.key}>
              <span className={`${styles.swatch} ${styles.swatchNone}`} aria-hidden="true" />
              None placed (dashed outline)
            </li>
          </ul>
          {chamber === "ca" ? (
            <p className={`small ${styles.note}`}>
              U.S. House districts count federal earmarks only. State budget projects are placed in
              State Senate and Assembly districts.
            </p>
          ) : null}
          <div className={`small secondary ${styles.source}`}>{source}</div>
        </div>
      </section>

      <section className="card" aria-labelledby="rank-heading">
        <h2 id="rank-heading" className="section-heading">
          {CHAMBER_LABEL[chamber]} districts ranked
        </h2>
        <p className="small secondary lede">
          The same figures as the map, as a table. Change the district type above the map.
        </p>
        {tables[chamber]}
      </section>
    </>
  );
}
