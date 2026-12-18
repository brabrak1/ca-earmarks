"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { ChamberKey } from "@/lib/data";
import { formatDollars, formatPerResident, formatResidents } from "@/lib/format";
import type { MapDistrict } from "@/lib/map-rows";
import table from "./Projects.module.css";
import styles from "./DistrictTable.module.css";

/**
 * Every district in a chamber, ranked by the measure the map shows. The keyboard
 * and screen-reader way to the map: same figures, and an Add to compare button
 * per row.
 */
export function DistrictTable({
  chamber,
  list,
  ranks,
  measure,
  pins,
  hoverId,
  full,
  onToggle,
}: {
  chamber: ChamberKey;
  list: MapDistrict[];
  ranks: Map<string, number>;
  measure: "perResident" | "total";
  pins: string[];
  hoverId: string | null;
  /** True when the comparison already has the most districts it can hold. */
  full: boolean;
  onToggle: (id: string) => void;
}) {
  const sorted = useMemo(
    () =>
      [...list].sort(
        (a, b) => (ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity),
      ),
    [list, ranks],
  );
  const house = chamber === "ca";
  const sortPer = measure === "perResident" ? "descending" : undefined;
  const sortTotal = measure === "total" ? "descending" : undefined;

  return (
    <div
      className={styles.scroll}
      role="region"
      aria-label="Ranking table, scrolls sideways on small screens"
      tabIndex={0}
    >
      <table className={`${table.table} ${styles.table}`}>
        <caption className="visually-hidden">
          Districts ranked by {measure === "total" ? "total project dollars" : "project dollars per resident"}
        </caption>
        <thead>
          <tr>
            <th scope="col" className={table.num}>
              Rank
            </th>
            <th scope="col">District</th>
            <th scope="col" className={table.num} aria-sort={sortPer}>
              Per resident
            </th>
            <th scope="col" className={table.num} aria-sort={sortTotal}>
              Total
            </th>
            <th scope="col" className={table.num}>
              Residents
            </th>
            {!house ? (
              <th scope="col" className={table.num}>
                State
              </th>
            ) : null}
            <th scope="col" className={table.num}>
              Federal
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((d) => {
            const pinned = pins.includes(d.id);
            const cls = [pinned ? styles.pinned : "", d.id === hoverId ? styles.hovered : ""]
              .filter(Boolean)
              .join(" ");
            return (
              <tr key={d.id} className={cls || undefined}>
                <td className={table.num}>{ranks.get(d.id) ?? "–"}</td>
                <td>
                  <div className={styles.district}>
                    <div>
                      <Link href={`/district/${d.id}`}>{d.label}</Link>
                      {pinned ? <span className={styles.tag}>Comparing</span> : null}
                      {d.member ? (
                        <span className={`small secondary ${styles.member}`}>{d.member}</span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className={`button ${pinned ? "button-secondary" : ""} ${styles.button}`}
                      onClick={() => onToggle(d.id)}
                      aria-label={`${pinned ? "Remove" : "Add"} ${d.label} ${pinned ? "from" : "to"} the comparison`}
                      aria-disabled={!pinned && full ? true : undefined}
                    >
                      {pinned ? "Remove" : "Compare"}
                    </button>
                  </div>
                </td>
                <td className={table.num}>
                  {d.perResident == null ? (
                    "–"
                  ) : measure === "perResident" ? (
                    <strong>{formatPerResident(d.perResident)}</strong>
                  ) : (
                    formatPerResident(d.perResident)
                  )}
                </td>
                <td className={table.num}>
                  {measure === "total" ? (
                    <strong>{formatDollars(d.amount)}</strong>
                  ) : (
                    formatDollars(d.amount)
                  )}
                </td>
                <td className={table.num}>{d.population != null ? formatResidents(d.population) : "–"}</td>
                {!house ? <td className={table.num}>{formatDollars(d.stateAmount)}</td> : null}
                <td className={table.num}>{formatDollars(d.federalAmount)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
