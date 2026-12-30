import type { Metadata } from "next";
import { data } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { portraitsGenerated } from "@/lib/portraits";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Methodology",
  description: "Where the Earmark Tracker's data comes from, how projects are placed in districts, and what it can't tell you.",
};

export default function Methodology() {
  return (
    <article className={`card ${styles.body}`} aria-labelledby="method-title">
      <p className="label">How it works</p>
      <h1 id="method-title" className="page-title">
        Methodology
      </h1>

      <section id="state" className={styles.body}>
        <h2 className="section-heading">State budget projects</h2>
        <p>
          State projects come from the text of the Budget Acts of {data.state.firstYear} through{" "}
          {data.state.lastYear} and the later budget bills that amended them, read from the
          Legislature&apos;s official bill files. They appear in two ways: the &ldquo;legislative
          priorities&rdquo; sections of 2021 to 2023, where every line is a project, and lines
          inside budget items such as &ldquo;$3,000,000 to the City of Perris for renovations at
          Patriot Park.&rdquo; Item lines are kept only when they name a city, county or a specific
          organization, not a state agency or statewide program. Amounts are as last amended,
          through bills chaptered {formatDate(data.state.asOf)}. Money a later budget took back
          through a separate reversion item isn&apos;t subtracted.
        </p>
        <p>
          No official source records which legislator asked for each state project, so none is
          credited to a legislator.
        </p>
      </section>

      <section id="federal" className={styles.body}>
        <h2 className="section-heading">Federal earmarks</h2>
        <p>
          Federal projects are Community Project Funding, the House&apos;s name for earmarks:
          money in an appropriations law for a specific local project at a member&apos;s request.
          Each law comes with disclosure tables naming every project, its amount and the members
          who requested it. These tables are read for fiscal years {data.federal.years[0]} onward,
          keeping California projects with at least one California House requester. Each member
          is shown with the district they held when the law passed.{" "}
          {data.federal.notes.map((n) => `Fiscal year ${n.fy}: ${n.text}`).join(" ")} Amounts are
          what the law provided, not what was requested.
        </p>
      </section>

      <section id="placing" className={styles.body}>
        <h2 className="section-heading">Placing projects in districts</h2>
        <p>
          Federal projects are placed at the recipient&apos;s street address from the
          member&apos;s request where one is given. Otherwise, and for every state project, the
          project is placed in the city, town, neighborhood or county it names. A project in a
          place that spans several districts appears in each, with the share of the place&apos;s
          2020 residents who live there.
        </p>
        <p>
          District totals add each project&apos;s amount times that share, so a $10 million
          project in a city split 60/40 between two districts counts $6 million and $4 million.
          When a project names several places, the shares are scaled so the project still adds up
          to its full amount. County-wide projects and projects that name no place aren&apos;t
          in any district total, but they are in the statewide totals and the project search.
        </p>
        <p>
          This matching is automatic and can be wrong. Every project links to the bill or
          disclosure table so you can read the original words.
        </p>
      </section>

      <section id="recipients" className={styles.body}>
        <h2 className="section-heading">Recipients</h2>
        <p>
          Recipients are grouped by name as each bill writes it, ignoring case, a leading
          &ldquo;the&rdquo; and trailing punctuation. Different spellings of the same
          organization can still appear separately.
        </p>
        <p>
          District pages also sort recipients into kinds, such as cities, counties, schools and
          nonprofits. No source records this, so a short list of rules reads it from the name:
          &ldquo;City of Fresno&rdquo; is a city and &ldquo;Glendale College Foundation&rdquo; a
          nonprofit. A name the rules don&apos;t recognize is &ldquo;Other or unclear,&rdquo;
          which includes many nonprofits and state projects that name a project instead of an
          organization. &ldquo;No recipient named&rdquo; means the bill or disclosure table lists
          none, as with about 40% of federal earmarks.
        </p>
      </section>

      <section id="median" className={styles.body}>
        <h2 className="section-heading">The median district</h2>
        <p>
          District pages compare a district with the median of its type: State Senate, State
          Assembly or U.S. House. Districts are lined up by project dollars and the median is
          halfway between the two in the middle. Dollars per resident are lined up separately, so
          the two medians can come from different districts.
        </p>
      </section>

      <section id="portraits" className={styles.body}>
        <h2 className="section-heading">Portraits</h2>
        <p>
          House members&apos; portraits are official congressional photos from the{" "}
          <a href="https://github.com/unitedstates/images">unitedstates/images</a> project, found
          by each member&apos;s Bioguide ID. State senators&apos; and Assemblymembers&apos;
          portraits are the official photos the{" "}
          <a href="https://www.senate.ca.gov/senators">California State Senate</a> and{" "}
          <a href="https://www.assembly.ca.gov/assemblymembers">California State Assembly</a>{" "}
          publish, as District Pulse lists them. Each is copied and resized when the data is
          copied, last on {formatDate(portraitsGenerated)}. A member without an official photo
          yet, such as a member-elect, is shown with initials.
        </p>
      </section>

      <section id="sources" className={styles.body}>
        <h2 className="section-heading">Sources and updates</h2>
        <p>
          State: {data.state.source}. Federal: {data.federal.source}. Projects are collected and
          placed by the data pipeline of{" "}
          <a href="https://github.com/brabrak1/DistrictPulse">District Pulse</a>, and this site
          copies them monthly. Data last copied {formatDate(data.generated)}.
        </p>
      </section>
    </article>
  );
}
