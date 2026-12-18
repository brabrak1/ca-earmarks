import type { Metadata } from "next";
import Link from "next/link";
import { Portrait } from "@/components/Portrait";
import table from "@/components/Projects.module.css";
import { Sparkline } from "@/components/Sparkline";
import { data } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { byYear, formatDollars, memberTotals } from "@/lib/stats";
import { FEDERAL_YEARS } from "@/lib/years";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Federal earmarks by member of Congress",
  description:
    "Every California House member who has had Community Project Funding enacted since fiscal year 2022, ranked by dollars requested.",
};

const FIRST = FEDERAL_YEARS[0];
const LAST = FEDERAL_YEARS[FEDERAL_YEARS.length - 1];

export default function MembersPage() {
  const rows = memberTotals.map((t, i) => ({
    t,
    rank: i + 1,
    years: byYear(t.projects, FEDERAL_YEARS),
  }));
  return (
    <>
      <section className="card" aria-labelledby="members-title">
        <p className="label">U.S. House</p>
        <h1 id="members-title" className="page-title">
          Federal earmarks by member of Congress
        </h1>
        <p className="lede">
          Community Project Funding names the House member who asked for each project, so
          it&apos;s the one kind of earmark we can credit to a person. A project two members asked
          for together counts in full for each. Districts are the ones each member held when the
          law passed.
        </p>
      </section>
      <section className="card" aria-labelledby="members-list">
        <h2 id="members-list" className="section-heading">
          {memberTotals.length} members, by dollars requested
        </h2>
        <p className="small secondary lede">
          Columns show each member&apos;s dollars by fiscal year, {FIRST} to {LAST}, on their own
          scale. A gray line is a year with none.
        </p>
        <ol className={styles.grid}>
          {rows.map(({ t, rank, years }) => (
            <li key={t.member.bioguide}>
              <article className={styles.card}>
                <div className="person">
                  <Portrait personKey={t.member.bioguide} name={t.member.name} title="Rep." />
                  <div>
                    <h3 className={styles.name}>
                      <Link href={`/member/${t.member.bioguide}`}>Rep. {t.member.name}</Link>
                    </h3>
                    <span className={`small secondary ${styles.rank}`}>
                      <span className="visually-hidden">Rank </span>#{rank} ·{" "}
                      {t.districtsHeld.join(", ")}
                    </span>
                  </div>
                </div>
                <div className={styles.figures}>
                  <div>
                    <span className={styles.amount}>{formatDollars(t.amount)}</span>
                    <span className={`small secondary ${styles.count}`}>
                      {t.count} projects
                    </span>
                  </div>
                  <div className={styles.years}>
                    <Sparkline
                      points={years.map((y) => ({
                        label: `FY ${y.year}: ${y.amount > 0 ? formatDollars(y.amount) : "none"}`,
                        value: y.amount,
                      }))}
                      summary={`By fiscal year: ${years
                        .map((y) => `${y.year}, ${y.amount > 0 ? formatDollars(y.amount) : "none"}`)
                        .join("; ")}.`}
                    />
                    <span className="small secondary" aria-hidden="true">
                      FY {String(FIRST).slice(2)}–{String(LAST).slice(2)}
                    </span>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>

        <p className="small secondary lede">
          Source: {data.federal.source}, as of {formatDate(data.federal.asOf)}. Portraits: the
          unitedstates/images project (<Link href="/methodology#portraits">credits</Link>).
        </p>

        <details className={styles.tableView}>
          <summary>Show as a table</summary>
          <div className={table.tableWrap}>
            <table className={table.table}>
              <caption className="visually-hidden">
                House members by federal earmark dollars requested, with dollars by fiscal year
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={table.num}>
                    Rank
                  </th>
                  <th scope="col">Member</th>
                  <th scope="col" className={table.num}>
                    Projects
                  </th>
                  {FEDERAL_YEARS.map((y) => (
                    <th key={y} scope="col" className={table.num}>
                      FY {y}
                    </th>
                  ))}
                  <th scope="col" className={table.num}>
                    Dollars requested
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ t, rank, years }) => (
                  <tr key={t.member.bioguide}>
                    <td className={table.num}>{rank}</td>
                    <td>
                      <Link href={`/member/${t.member.bioguide}`}>Rep. {t.member.name}</Link>
                      <span className="small secondary"> · {t.districtsHeld.join(", ")}</span>
                    </td>
                    <td className={table.num}>{t.count}</td>
                    {years.map((y) => (
                      <td key={y.year} className={table.num}>
                        {y.amount > 0 ? formatDollars(y.amount) : "–"}
                      </td>
                    ))}
                    <td className={table.num}>
                      <strong>{formatDollars(t.amount)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </>
  );
}
