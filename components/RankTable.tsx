import Link from "next/link";
import { members, TITLE, type ChamberKey } from "@/lib/data";
import { formatDollars, type DistrictTotal } from "@/lib/stats";
import styles from "./Projects.module.css";

/** Every district in a chamber, by placed project dollars. */
export function RankTable({ chamber, list }: { chamber: ChamberKey; list: DistrictTotal[] }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption className="visually-hidden">Districts by project dollars</caption>
        <thead>
          <tr>
            <th scope="col" className={styles.num}>
              Rank
            </th>
            <th scope="col">District</th>
            {chamber !== "ca" ? (
              <th scope="col" className={styles.num}>
                State
              </th>
            ) : null}
            <th scope="col" className={styles.num}>
              Federal
            </th>
            <th scope="col" className={styles.num}>
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {list.map((t, i) => {
            const m = members[t.district.id];
            return (
              <tr key={t.district.id}>
                <td className={styles.num}>{i + 1}</td>
                <td>
                  <Link href={`/district/${t.district.id}`}>{t.district.label}</Link>
                  <span className="small secondary">
                    {m?.name ? ` · ${TITLE[chamber]} ${m.name}` : m?.status === "vacant" ? " · Vacant" : ""}
                  </span>
                </td>
                {chamber !== "ca" ? <td className={styles.num}>{formatDollars(t.stateAmount)}</td> : null}
                <td className={styles.num}>{formatDollars(t.federalAmount)}</td>
                <td className={styles.num}>
                  <strong>{formatDollars(t.amount)}</strong>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
