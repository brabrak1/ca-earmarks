import Link from "next/link";
import { countProjects, formatDollars } from "@/lib/format";
import type { YearRow } from "@/lib/year-rows";
import table from "./Projects.module.css";
import styles from "./Charts.module.css";

export type Cell = { text: string; href?: string };

/** A chart's figures as a table, closed until asked for. */
export function ChartTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  /** The first cell of each row is its heading. */
  rows: Cell[][];
}) {
  const show = (c: Cell) => (c.href ? <Link href={c.href}>{c.text}</Link> : c.text);
  return (
    <details className={styles.details}>
      <summary className={styles.summary}>
        Show as a table<span className="visually-hidden">: {caption}</span>
      </summary>
      <div className={styles.scroll}>
        <table className={table.table}>
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={h} scope="col" className={i ? table.num : undefined}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([first, ...rest]) => (
              <tr key={first.text}>
                <th scope="row">{show(first)}</th>
                {rest.map((c, i) => (
                  <td key={i} className={table.num}>
                    {show(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** The table for a by-year chart, newest year first. */
export function YearTable({
  rows,
  caption,
  federalOnly,
  links,
}: {
  rows: YearRow[];
  caption: string;
  federalOnly?: boolean;
  /** Link each figure to its projects in the statewide explorer. */
  links?: boolean;
}) {
  const cell = (r: YearRow, source: "state" | "federal"): Cell => {
    const v = r[source];
    if (!v) return { text: "No data" };
    return {
      text: `${formatDollars(v.amount)} · ${countProjects(v.count)}`,
      href: links && v.count ? `/projects?source=${source}&year=${r.year}` : undefined,
    };
  };
  return (
    <ChartTable
      caption={caption}
      head={federalOnly ? ["Fiscal year", "Federal earmarks"] : ["Year", "State budget", "Federal earmarks"]}
      rows={[...rows].reverse().map((r) => [
        { text: String(r.year) },
        ...(federalOnly ? [] : [cell(r, "state")]),
        cell(r, "federal"),
      ])}
    />
  );
}
