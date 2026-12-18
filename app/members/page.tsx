import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/Projects.module.css";
import { formatDollars, memberTotals } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Federal earmarks by member of Congress",
  description:
    "Every California House member who has had Community Project Funding enacted since fiscal year 2022, ranked by dollars requested.",
};

export default function MembersPage() {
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
      <section className="card" aria-label="Members">
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="visually-hidden">House members by federal earmark dollars requested</caption>
            <thead>
              <tr>
                <th scope="col" className={styles.num}>
                  Rank
                </th>
                <th scope="col">Member</th>
                <th scope="col" className={styles.num}>
                  Projects
                </th>
                <th scope="col" className={styles.num}>
                  Dollars requested
                </th>
              </tr>
            </thead>
            <tbody>
              {memberTotals.map((t, i) => (
                <tr key={t.member.bioguide}>
                  <td className={styles.num}>{i + 1}</td>
                  <td>
                    <Link href={`/member/${t.member.bioguide}`}>Rep. {t.member.name}</Link>
                    <span className="small secondary"> · {t.districtsHeld.join(", ")}</span>
                  </td>
                  <td className={styles.num}>{t.count}</td>
                  <td className={styles.num}>
                    <strong>{formatDollars(t.amount)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
