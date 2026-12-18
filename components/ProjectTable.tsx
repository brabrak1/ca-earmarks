import type { Earmark } from "@/lib/data";
import { formatPercent } from "@/lib/format";
import styles from "./Projects.module.css";

export type TableRow = Earmark & { share?: number | null };

/** Projects, largest first, with source, recipient, place and bill. */
export function ProjectTable({
  list,
  caption,
  shareLabel,
  limit,
}: {
  list: TableRow[];
  caption: string;
  /** e.g. "of its residents in AD 52", shown when a row has a share under 1. */
  shareLabel?: string;
  limit?: number;
}) {
  const rows = list.slice().sort((a, b) => b.amount - a.amount);
  const shown = limit ? rows.slice(0, limit) : rows;
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Project</th>
            <th scope="col" className={styles.num}>
              Year
            </th>
            <th scope="col" className={styles.num}>
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.id}>
              <td>
                <p className={styles.projectText}>{p.title}</p>
                {p.requestedBy.length ? (
                  <p className={`small ${styles.meta}`}>
                    Requested by{" "}
                    {p.requestedBy.map((m) => `Rep. ${m.name} (${m.district} at the time)`).join(" and ")}
                  </p>
                ) : null}
                <p className={`small secondary ${styles.meta}`}>
                  {p.source === "state" ? "State budget · " : "Federal earmark · "}
                  {p.recipient ? <>{p.recipient} · </> : null}
                  {p.place ? (
                    <>
                      {p.place}
                      {shareLabel && p.share != null && p.share < 1 ? (
                        <> ({formatPercent(p.share)} {shareLabel})</>
                      ) : null}
                      {" · "}
                    </>
                  ) : null}
                  <a href={p.url} target="_blank" rel="noopener noreferrer">
                    {p.bill}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                </p>
              </td>
              <td className={styles.num}>{p.source === "federal" ? `FY ${p.year}` : p.year}</td>
              <td className={styles.num}>${p.amount.toLocaleString("en-US")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
