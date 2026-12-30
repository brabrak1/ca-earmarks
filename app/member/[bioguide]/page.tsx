import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarsChart, YearChart } from "@/components/Charts";
import { ChartTable, YearTable } from "@/components/ChartTable";
import { Portrait } from "@/components/Portrait";
import { ProjectTable } from "@/components/ProjectTable";
import { SourceNote } from "@/components/SourceNote";
import { Stats } from "@/components/Stats";
import { data } from "@/lib/data";
import { countProjects } from "@/lib/format";
import {
  byAppropriationsBill,
  formatDollars,
  memberByBioguide,
  memberTotals,
  recipientKey,
} from "@/lib/stats";
import { federalYearRows } from "@/lib/year-rows";
import { FEDERAL_YEARS } from "@/lib/years";

export const dynamicParams = false;

export function generateStaticParams() {
  return memberTotals.map((t) => ({ bioguide: t.member.bioguide }));
}

export async function generateMetadata({ params }: PageProps<"/member/[bioguide]">): Promise<Metadata> {
  const { bioguide } = await params;
  const t = memberByBioguide[bioguide];
  if (!t) return {};
  return {
    title: `Earmarks requested by Rep. ${t.member.name}`,
    description: `${t.count} federal Community Project Funding projects worth ${formatDollars(t.amount)} that Rep. ${t.member.name} requested since fiscal year ${FEDERAL_YEARS[0]}.`,
  };
}

export default async function MemberPage({ params }: PageProps<"/member/[bioguide]">) {
  const { bioguide } = await params;
  const t = memberByBioguide[bioguide];
  if (!t) notFound();
  const rank = memberTotals.indexOf(t) + 1;
  const recipients = new Set(t.projects.map((p) => recipientKey(p.recipient ?? p.title)));
  const years = federalYearRows(t.projects);
  const bills = byAppropriationsBill(t.projects);
  return (
    <>
      <section className="card" aria-labelledby="member-title">
        <div className="page-head">
          <Portrait personKey={t.member.bioguide} name={t.member.name} title="Rep." size="large" />
          <div>
            <p className="label">U.S. House · {t.districtsHeld.join(", ")}</p>
            <h1 id="member-title" className="page-title">
              Earmarks requested by Rep. {t.member.name}
            </h1>
          </div>
        </div>
        <p className="lede">
          Federal Community Project Funding enacted since fiscal year {FEDERAL_YEARS[0]}, as the
          House and Senate Appropriations Committees disclose it.{" "}
          <Link href={`/projects?q=${encodeURIComponent(t.member.name)}`}>Search these projects</Link>
        </p>
        <Stats
          tiles={[
            {
              label: "Dollars requested",
              value: formatDollars(t.amount),
              note: `Rank ${rank} of ${memberTotals.length} California members`,
            },
            { label: "Projects", value: String(t.count), note: `${recipients.size} recipients` },
            ...(t.sharedAmount > 0
              ? [
                  {
                    label: "Requested with another member",
                    value: formatDollars(t.sharedAmount),
                    note: "Counted in full for each member",
                  },
                ]
              : []),
          ]}
        />
      </section>
      <section className="card" aria-labelledby="member-years">
        <h2 id="member-years" className="section-heading">
          By fiscal year
        </h2>
        <YearChart
          rows={years}
          federalOnly
          label={`Column chart of earmark dollars Rep. ${t.member.name} requested, by fiscal year`}
        />
        {data.federal.notes.length ? (
          <p className="small secondary lede">
            {data.federal.notes.map((n) => `Fiscal year ${n.fy}: ${n.text}`).join(" ")}
          </p>
        ) : null}
        <YearTable
          rows={years}
          federalOnly
          caption={`Earmark dollars Rep. ${t.member.name} requested, by fiscal year`}
        />
        <SourceNote state={false} />
      </section>
      <section className="card" aria-labelledby="member-bills">
        <h2 id="member-bills" className="section-heading">
          By appropriations bill
        </h2>
        <p className="small secondary lede">
          Each yearly spending bill funds a set of federal agencies. Transportation and Housing,
          for example, covers the Departments of Transportation and of Housing and Urban
          Development.
        </p>
        <BarsChart
          color="federal"
          label={`Bar chart of earmark dollars Rep. ${t.member.name} requested, by appropriations bill`}
          bars={bills.map((b) => ({
            label: b.bill,
            value: b.amount,
            display: formatDollars(b.amount),
            detail: countProjects(b.count),
          }))}
        />
        <ChartTable
          caption={`Earmark dollars Rep. ${t.member.name} requested, by appropriations bill`}
          head={["Bill", "Dollars", "Projects"]}
          rows={bills.map((b) => [
            { text: b.bill },
            { text: formatDollars(b.amount) },
            { text: String(b.count) },
          ])}
        />
        <SourceNote state={false} />
      </section>
      <section className="card" aria-labelledby="member-projects">
        <h2 id="member-projects" className="section-heading">
          Projects
        </h2>
        <ProjectTable list={t.projects} caption={`Projects requested by Rep. ${t.member.name}`} />
      </section>
    </>
  );
}
