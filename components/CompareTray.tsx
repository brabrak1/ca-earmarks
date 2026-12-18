"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { ChamberKey } from "@/lib/data";
import { formatDollars, formatPerResident, formatResidents } from "@/lib/format";
import type { DistrictBreakdown, MapDistrict } from "@/lib/map-rows";
import type { Measure } from "./DistrictsExplorer";
import { Portrait } from "./Portrait";
import styles from "./CompareTray.module.css";

// Recharts is only needed once something is pinned, so it loads then.
const CompareCharts = dynamic(() => import("./CompareCharts").then((m) => m.CompareCharts), {
  ssr: false,
  loading: () => <div className={`${styles.chartsLoading} skeleton`} aria-hidden="true" />,
});

const MEASURE_RANK: Record<Measure, string> = {
  perResident: "per resident",
  total: "in total dollars",
};

export function CompareTray({
  chamber,
  districts,
  breakdowns,
  years,
  federalStart,
  ranks,
  of,
  measure,
  onRemove,
}: {
  chamber: ChamberKey;
  /** The pinned districts, in the order they were pinned. */
  districts: MapDistrict[];
  breakdowns: Record<string, DistrictBreakdown>;
  years: number[];
  federalStart: number;
  ranks: Map<string, number>;
  of: number;
  measure: Measure;
  onRemove: (id: string) => void;
}) {
  return (
    <section className={`card ${styles.tray}`} aria-labelledby="compare-heading">
      <h2 id="compare-heading" className="section-heading">
        Compare districts
      </h2>
      {districts.length === 0 ? (
        <p className={styles.hint}>Click up to three districts on the map to compare them.</p>
      ) : (
        <>
          <ul className={styles.cards} data-count={districts.length}>
            {districts.map((d) => {
              const rank = ranks.get(d.id);
              return (
                <li key={d.id} className={styles.card}>
                  <div className="person">
                    {d.memberName ? (
                      <Portrait
                        personKey={d.personKey}
                        name={d.memberName}
                        title={d.memberTitle ?? ""}
                      />
                    ) : null}
                    <div>
                      <h3 className={styles.cardTitle}>{d.label}</h3>
                      <p className="small secondary">{d.name}</p>
                      <p className="small">
                        {d.memberName
                          ? `${d.memberTitle} ${d.memberName}${d.party ? ` (${d.party})` : ""}`
                          : "Vacant seat"}
                      </p>
                    </div>
                  </div>
                  <dl className={styles.figures}>
                    <div>
                      <dt className="label">Total</dt>
                      <dd className={styles.value}>{formatDollars(d.amount)}</dd>
                      <dd className="small secondary">{d.count} projects</dd>
                    </div>
                    <div>
                      <dt className="label">Per resident</dt>
                      <dd className={styles.value}>
                        {d.perResident != null ? formatPerResident(d.perResident) : "–"}
                      </dd>
                      <dd className="small secondary">
                        {d.population != null
                          ? `${formatResidents(d.population)} residents`
                          : "No estimate"}
                      </dd>
                    </div>
                  </dl>
                  <p className="small">
                    Rank <strong>{rank ?? "–"}</strong> of {of} {MEASURE_RANK[measure]}
                  </p>
                  <div className={styles.actions}>
                    <Link href={`/district/${d.id}`} className="button">
                      View district
                    </Link>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => onRemove(d.id)}
                      aria-label={`Remove ${d.label} from the comparison`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <CompareCharts
            chamber={chamber}
            districts={districts}
            breakdowns={breakdowns}
            years={years}
            federalStart={federalStart}
          />
        </>
      )}
    </section>
  );
}
