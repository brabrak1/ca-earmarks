import type { Metadata } from "next";
import Link from "next/link";
import { BarList } from "@/components/BarList";
import { ChamberTabs } from "@/components/ChamberTabs";
import { Portrait } from "@/components/Portrait";
import { Stats } from "@/components/Stats";
import { CHAMBER_LABEL, CHAMBERS, data, earmarks } from "@/lib/data";
import {
  byYear,
  formatDollars,
  memberTotals,
  recipientTotals,
  stateFiscalYear,
  total,
  totalsByChamber,
} from "@/lib/stats";
import { FEDERAL_YEARS, STATE_YEARS } from "@/lib/years";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: { absolute: "California Earmark Tracker: where state and federal project money goes" },
};

const state = earmarks.filter((p) => p.source === "state");
const federal = earmarks.filter((p) => p.source === "federal");
const TOP = 10;

export default function Home() {
  const fedNotes = data.federal.notes;
  return (
    <>
      <section className={`card ${styles.hero}`} aria-labelledby="home-title">
        <p className="label">California state budget and federal earmarks</p>
        <h1 id="home-title" className="page-title">
          Where California&apos;s project money goes
        </h1>
        <p className={styles.lede}>
          Each year the Legislature&apos;s budget names hundreds of local projects to fund, and
          Congress funds projects that California&apos;s House members request. This site puts
          both in one place, by district, by member of Congress and by recipient.
        </p>
        <Stats
          tiles={[
            {
              label: "State budget projects",
              value: formatDollars(total(state)),
              note: `${state.length.toLocaleString("en-US")} projects, Budget Acts of ${data.state.firstYear} to ${data.state.lastYear}`,
            },
            {
              label: "Federal earmarks",
              value: formatDollars(total(federal)),
              note: `${federal.length.toLocaleString("en-US")} projects, fiscal years ${FEDERAL_YEARS[0]} to ${FEDERAL_YEARS[FEDERAL_YEARS.length - 1]}`,
            },
            {
              label: "Recipients",
              value: recipientTotals.length.toLocaleString("en-US"),
              note: "Cities, counties, schools, nonprofits and agencies",
            },
          ]}
        />
        <div className={styles.actions}>
          <Link href="/projects" className="button button-large">
            Search every project
          </Link>
          <Link href="/districts" className="button button-large button-secondary">
            Compare districts
          </Link>
        </div>
      </section>

      <div className={styles.grid}>
        <section className="card" aria-labelledby="state-years">
          <h2 id="state-years" className="section-heading">
            State budget projects by year
          </h2>
          <BarList
            label="State budget project dollars by Budget Act year"
            bars={byYear(state, STATE_YEARS)
              .reverse()
              .map((y) => ({
                key: String(y.year),
                label: `${y.year} (${stateFiscalYear(y.year)})`,
                value: y.amount,
                display: formatDollars(y.amount),
                detail: `${y.count} projects`,
                href: `/projects?source=state&year=${y.year}`,
              }))}
          />
          <p className={`small secondary ${styles.note}`}>
            By Budget Act year. Amounts are as last amended.
          </p>
        </section>

        <section className="card" aria-labelledby="fed-years">
          <h2 id="fed-years" className="section-heading">
            Federal earmarks by fiscal year
          </h2>
          <BarList
            label="Federal earmark dollars by fiscal year"
            emptyText="No earmarks"
            bars={byYear(federal, FEDERAL_YEARS)
              .reverse()
              .map((y) => ({
                key: String(y.year),
                label: `FY ${y.year}`,
                value: y.amount,
                display: formatDollars(y.amount),
                detail: `${y.count} projects`,
                href: `/projects?source=federal&year=${y.year}`,
              }))}
          />
          {fedNotes.length ? (
            <p className={`small secondary ${styles.note}`}>
              {fedNotes.map((n) => `Fiscal year ${n.fy}: ${n.text}`).join(" ")}
            </p>
          ) : null}
        </section>
      </div>

      <section className="card" aria-labelledby="top-districts">
        <h2 id="top-districts" className="section-heading">
          Districts with the most project dollars
        </h2>
        <p className="small secondary">
          State and federal projects placed in each district. A project in a city that spans
          several districts is split by where the city&apos;s residents live.
        </p>
        <ChamberTabs
          tabs={CHAMBERS.map((c) => ({
            key: c,
            label: CHAMBER_LABEL[c],
            panel: (
              <BarList
                label={`${CHAMBER_LABEL[c]} districts with the most project dollars`}
                bars={totalsByChamber[c].slice(0, TOP).map((t) => ({
                  key: t.district.id,
                  label: `${t.district.label}`,
                  value: t.amount,
                  display: formatDollars(t.amount),
                  detail: `${t.count} projects`,
                  href: `/district/${t.district.id}`,
                }))}
              />
            ),
          }))}
        />
        <p className={styles.more}>
          <Link href="/districts">See every district</Link>
        </p>
      </section>

      <div className={styles.grid}>
        <section className="card" aria-labelledby="top-members">
          <h2 id="top-members" className="section-heading">
            House members by earmarks requested
          </h2>
          <BarList
            label="California House members by federal earmark dollars requested"
            bars={memberTotals.slice(0, TOP).map((t) => ({
              key: t.member.bioguide,
              label: t.member.name,
              value: t.amount,
              display: formatDollars(t.amount),
              detail: `${t.count} projects`,
              href: `/member/${t.member.bioguide}`,
              image: (
                <Portrait personKey={t.member.bioguide} name={t.member.name} title="Rep." size="small" />
              ),
            }))}
          />
          <p className={`small secondary ${styles.note}`}>
            Federal Community Project Funding only. The state budget doesn&apos;t record which
            legislator asked for each project.
          </p>
          <p className={styles.more}>
            <Link href="/members">See every member</Link>
          </p>
        </section>

        <section className="card" aria-labelledby="top-recipients">
          <h2 id="top-recipients" className="section-heading">
            Biggest recipients
          </h2>
          <BarList
            label="Recipients with the most state and federal project dollars"
            bars={recipientTotals.slice(0, TOP).map((t) => ({
              key: t.name,
              label: t.name,
              value: t.amount,
              display: formatDollars(t.amount),
              detail: `${t.count} projects`,
              href: `/projects?q=${encodeURIComponent(t.name)}`,
            }))}
          />
          <p className={`small secondary ${styles.note}`}>
            State and federal combined, as each bill names the recipient.
          </p>
        </section>
      </div>
    </>
  );
}
