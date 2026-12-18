"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { binOf, quantileBreaks } from "@/lib/bins";
import type { ChamberKey } from "@/lib/data";
import { formatDollars, formatPerResident } from "@/lib/format";
import type { DistrictBreakdown, MapDistrict } from "@/lib/map-rows";
import { CompareTray } from "./CompareTray";
import { DistrictTable } from "./DistrictTable";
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

export type Measure = "perResident" | "total";
const MEASURE_OPTIONS: { key: Measure; label: string }[] = [
  { key: "perResident", label: "Dollars per resident" },
  { key: "total", label: "Total dollars" },
];
export const MEASURE_TEXT: Record<Measure, string> = {
  perResident: "project dollars per resident",
  total: "total project dollars",
};

const BINS = 5;
/** Most districts that can be pinned for comparison at once. */
export const MAX_PINS = 3;
const NO_PINS: Record<ChamberKey, string[]> = { sd: [], ad: [], ca: [] };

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
  breakdowns,
  years,
  federalStart,
  source,
}: {
  rows: Record<ChamberKey, MapDistrict[]>;
  /** By-year dollars and top recipients for each district, for the compare charts. */
  breakdowns: Record<string, DistrictBreakdown>;
  /** The years the by-year chart covers. */
  years: number[];
  /** First federal fiscal year with data. */
  federalStart: number;
  /** Sources and as-of dates, shown under the legend. */
  source: ReactNode;
}) {
  const [chamber, setChamberState] = useState<ChamberKey>("ad");
  const [measure, setMeasure] = useState<Measure>("perResident");
  const [hoverId, setHoverId] = useState<string | null>(null);
  // Pins are kept per district type, so switching back restores them.
  const [pinsBy, setPinsBy] = useState<Record<ChamberKey, string[]>>(NO_PINS);
  const [notice, setNotice] = useState("");
  // On touch screens a tap opens this panel instead of pinning straight away.
  const [tappedId, setTappedId] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const pointRef = useRef<MapPoint | null>(null);

  const setChamber = (c: ChamberKey) => {
    setChamberState(c);
    setHoverId(null);
    setTappedId(null);
    setNotice("");
  };

  const pins = pinsBy[chamber];
  function togglePin(id: string) {
    const cur = pinsBy[chamber];
    const label = rows[chamber].find((d) => d.id === id)?.label ?? id;
    if (cur.includes(id)) {
      setPinsBy({ ...pinsBy, [chamber]: cur.filter((x) => x !== id) });
      setNotice(`Removed ${label} from the comparison.`);
    } else if (cur.length >= MAX_PINS) {
      setNotice(`You can compare up to ${MAX_PINS} districts. Remove one to add ${label}.`);
    } else {
      setPinsBy({ ...pinsBy, [chamber]: [...cur, id] });
      setNotice(`Added ${label} to the comparison.`);
    }
  }

  // Read ?chamber=ad&compare=ad-52,ad-31 once on load, so a comparison can be shared.
  const [loadedUrl, setLoadedUrl] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const c = q.get("chamber") as ChamberKey | null;
    const valid = c && c in rows ? c : null;
    const ids = (q.get("compare") ?? "").split(",").filter(Boolean);
    const target = valid ?? (ids[0]?.split("-")[0] as ChamberKey | undefined);
    if (target && target in rows) {
      const known = new Set(rows[target].map((d) => d.id));
      // Reading the address on load is an external sync, not derived state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setChamberState(target);
      setPinsBy({ ...NO_PINS, [target]: [...new Set(ids)].filter((id) => known.has(id)).slice(0, MAX_PINS) });
    }
    setLoadedUrl(true);
  }, [rows]);

  // Keep the address in step, without adding a history entry for every click.
  useEffect(() => {
    if (!loadedUrl) return;
    const q = new URLSearchParams(window.location.search);
    q.set("chamber", chamber);
    if (pins.length) q.set("compare", pins.join(","));
    else q.delete("compare");
    const next = `${window.location.pathname}?${q.toString()}`.replace(/%2C/g, ",");
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, "", next);
    }
  }, [loadedUrl, chamber, pins]);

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

  const hovered = hoverId && !tappedId ? byId.get(hoverId) : undefined;
  const tapped = tappedId ? byId.get(tappedId) : undefined;
  useEffect(() => {
    if (tappedId) panelRef.current?.focus();
  }, [tappedId]);
  const closePanel = () => {
    setTappedId(null);
    setHoverId(null);
  };
  const pinned = pins.map((id) => byId.get(id)).filter((d): d is MapDistrict => !!d);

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
            outlined={pins}
            label={`Map of California ${CHAMBER_LABEL[chamber]} districts shaded by ${MEASURE_TEXT[measure]}. The ranking table below has the same figures.`}
            onHover={(id, point) => {
              pointRef.current = point;
              setHoverId(id);
              placeTip();
            }}
            onSelect={(id, { touch }) => {
              if (touch) {
                setTappedId(id);
                setHoverId(id);
              } else togglePin(id);
            }}
          />
          {hovered ? (
            // The same figures are in the table, so the hover label is hidden from screen readers.
            <div ref={tipRef} className={styles.tip} aria-hidden="true">
              <Facts d={hovered} rank={ranks.get(hovered.id)} of={list.length} measure={measure} />
              <p className={styles.tipHint}>
                {pins.includes(hovered.id)
                  ? "Click to remove it from the comparison"
                  : pins.length >= MAX_PINS
                    ? `${MAX_PINS} districts pinned: remove one to add this`
                    : "Click to compare it with others"}
              </p>
            </div>
          ) : null}
        </div>

        <p className="visually-hidden" aria-live="polite">
          {notice}
        </p>
        {notice && pins.length >= MAX_PINS && notice.startsWith("You can") ? (
          <p className={`small ${styles.notice}`}>{notice}</p>
        ) : null}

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

      {tapped ? (
        <section
          ref={panelRef}
          tabIndex={-1}
          className={styles.sheet}
          aria-label={`${tapped.label} details`}
        >
          <Facts d={tapped} rank={ranks.get(tapped.id)} of={list.length} measure={measure} />
          <div className={styles.sheetActions}>
            <button
              type="button"
              className={`button ${pins.includes(tapped.id) ? "button-secondary" : ""}`}
              onClick={() => {
                // When the comparison is full, keep the panel open: its note explains why.
                if (!pins.includes(tapped.id) && pins.length >= MAX_PINS) return;
                togglePin(tapped.id);
                closePanel();
              }}
              aria-disabled={!pins.includes(tapped.id) && pins.length >= MAX_PINS ? true : undefined}
            >
              {pins.includes(tapped.id) ? "Remove from compare" : "Add to compare"}
            </button>
            <Link href={`/district/${tapped.id}`} className="button button-secondary">
              View district
            </Link>
            <button type="button" className="button button-secondary" onClick={closePanel}>
              Close
            </button>
          </div>
          {!pins.includes(tapped.id) && pins.length >= MAX_PINS ? (
            <p className="small secondary">
              {MAX_PINS} districts are pinned. Remove one to add {tapped.label}.
            </p>
          ) : null}
        </section>
      ) : null}

      <CompareTray
        chamber={chamber}
        districts={pinned}
        breakdowns={breakdowns}
        years={years}
        federalStart={federalStart}
        ranks={ranks}
        of={list.length}
        measure={measure}
        onRemove={togglePin}
      />

      <section className="card" aria-labelledby="rank-heading">
        <h2 id="rank-heading" className="section-heading">
          {CHAMBER_LABEL[chamber]} districts ranked
        </h2>
        <p className="small secondary lede">
          The same figures as the map, ranked by {MEASURE_TEXT[measure]}. Change the district type
          and measure above the map. Add up to {MAX_PINS} districts to the comparison.
        </p>
        <DistrictTable
          chamber={chamber}
          list={list}
          ranks={ranks}
          measure={measure}
          pins={pins}
          hoverId={hoverId}
          full={pins.length >= MAX_PINS}
          onToggle={togglePin}
        />
      </section>
    </>
  );
}
