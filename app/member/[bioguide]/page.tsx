import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarList } from "@/components/BarList";
import { Portrait } from "@/components/Portrait";
import { ProjectTable } from "@/components/ProjectTable";
import { Stats } from "@/components/Stats";
import { formatDollars, memberByBioguide, memberTotals, byYear, recipientKey } from "@/lib/stats";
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
        <BarList
          label={`Earmark dollars Rep. ${t.member.name} requested, by fiscal year`}
          emptyText="None"
          bars={byYear(t.projects, FEDERAL_YEARS)
            .reverse()
            .map((y) => ({
              key: String(y.year),
              label: `FY ${y.year}`,
              value: y.amount,
              display: formatDollars(y.amount),
              detail: `${y.count} projects`,
            }))}
        />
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
