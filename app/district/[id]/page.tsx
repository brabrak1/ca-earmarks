import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarsChart, YearChart } from "@/components/Charts";
import { ChartTable, YearTable } from "@/components/ChartTable";
import { Portrait } from "@/components/Portrait";
import { ProjectTable, type TableRow } from "@/components/ProjectTable";
import { SourceNote } from "@/components/SourceNote";
import { Stats } from "@/components/Stats";
import {
  CHAMBER_LABEL,
  districtById,
  districts,
  members,
  TITLE,
} from "@/lib/data";
import { countProjects, formatPerResident, joinNames } from "@/lib/format";
import { RECIPIENT_TYPE_LABEL } from "@/lib/recipient-types";
import {
  chamberMedians,
  districtRank,
  districtRecipientTypes,
  formatDollars,
  memberByBioguide,
  placedInDistrict,
  total,
} from "@/lib/stats";
import { federalYearRows, yearRows } from "@/lib/year-rows";
import { FEDERAL_YEARS, STATE_YEARS } from "@/lib/years";
import styles from "./page.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return districts.map((d) => ({ id: d.id }));
}

/** Projects placed in a district, with the district's share of each. */
function placedIn(id: string): TableRow[] {
  return placedInDistrict(id).map(({ project, share }) => ({ ...project, share }));
}

export async function generateMetadata({ params }: PageProps<"/district/[id]">): Promise<Metadata> {
  const { id } = await params;
  const d = districtById[id];
  if (!d) return {};
  const r = districtRank(id);
  return {
    title: `Project dollars in ${d.label}`,
    description: `State budget projects and federal earmarks placed in California ${d.name}: ${formatDollars(r?.total.amount ?? 0)} in all.`,
  };
}

const IN_DISTRICT = 0.9;

/** "AD 52's $90.6 million is 24% above the median, $73 million." */
function versusMedian(label: string, here: number, median: number): string {
  if (median <= 0) return "";
  const pct = Math.round((here / median - 1) * 100);
  const how = pct === 0 ? "about the same as" : `${Math.abs(pct)}% ${pct > 0 ? "above" : "below"}`;
  return `${label}\u2019s ${formatDollars(here)} is ${how} the median, ${formatDollars(median)}.`;
}

export default async function DistrictPage({ params }: PageProps<"/district/[id]">) {
  const { id } = await params;
  const d = districtById[id];
  if (!d) notFound();
  const m = members[id];
  const r = districtRank(id)!;
  const list = placedIn(id);
  const whole = list.filter((p) => (p.share ?? 0) >= IN_DISTRICT);
  const shared = list.filter((p) => (p.share ?? 0) < IN_DISTRICT);
  const state = list.filter((p) => p.source === "state");
  const federal = list.filter((p) => p.source === "federal");
  const weighted = (rows: TableRow[]) =>
    rows.map((p) => ({ ...p, amount: p.amount * (p.share ?? 1) }));
  const house = d.chamber === "ca";
  const years = (house ? federalYearRows : yearRows)(weighted(list));
  const types = districtRecipientTypes(id);
  const medians = chamberMedians[d.chamber];
  const comparisons = [
    { title: "Project dollars", here: r.total.amount, median: medians.amount, format: formatDollars },
    ...(r.total.perResident != null
      ? [
          {
            title: "Dollars per resident",
            here: r.total.perResident,
            median: medians.perResident,
            format: formatPerResident,
          },
        ]
      : []),
  ];
  const rep = m?.bioguide ? memberByBioguide[m.bioguide] : undefined;

  return (
    <>
      <section className="card" aria-labelledby="district-title">
        <p className="label">{CHAMBER_LABEL[d.chamber]}</p>
        <h1 id="district-title" className="page-title">
          {d.name} ({d.label})
        </h1>
        {m?.name && m.status !== "vacant" ? (
          <div className={`person ${styles.rep}`}>
            <Portrait
              personKey={d.chamber === "ca" ? m.bioguide : d.id}
              name={m.name}
              title={TITLE[d.chamber]}
            />
            <p>
              <span className="label">
                {m.status === "elect" ? `${TITLE[d.chamber]}-elect` : TITLE[d.chamber]}
              </span>
              <br />
              {rep ? (
                <Link href={`/member/${rep.member.bioguide}`} className={styles.repName}>
                  {m.name}
                </Link>
              ) : (
                <span className={styles.repName}>{m.name}</span>
              )}
              {m.party ? <span className="secondary"> ({m.party})</span> : null}
              {m.statusText ? <span className="small secondary"> · {m.statusText}</span> : null}
            </p>
          </div>
        ) : null}
        <p className="lede">
          {m?.status === "vacant" ? <>This seat is vacant. </> : null}
          Covers parts of {joinNames(d.counties.map((c) => c.name))}{" "}
          {d.counties.length === 1 ? "County" : "counties"}.{" "}
          <a href={`https://districtpulse.vercel.app/district/${d.id}`}>
            See how {d.label} is doing on District Pulse
          </a>
        </p>
        <Stats
          tiles={[
            {
              label: "Project dollars here",
              value: formatDollars(r.total.amount),
              note: `Rank ${r.rank} of ${r.of} ${CHAMBER_LABEL[d.chamber]} districts`,
            },
            ...(d.chamber !== "ca"
              ? [
                  {
                    label: "State budget",
                    value: formatDollars(r.total.stateAmount),
                    note: `${state.length} projects since ${STATE_YEARS[0]}`,
                  },
                ]
              : []),
            {
              label: "Federal earmarks",
              value: formatDollars(r.total.federalAmount),
              note: `${federal.length} projects since fiscal year ${FEDERAL_YEARS[0]}`,
            },
            ...(rep
              ? [
                  {
                    label: `Requested by Rep. ${m!.name}`,
                    value: formatDollars(rep.amount),
                    note: `${rep.count} projects anywhere in California`,
                  },
                ]
              : []),
          ]}
        />
      </section>

      <section className="card" aria-labelledby="by-year">
        <h2 id="by-year" className="section-heading">
          Project dollars by year
        </h2>
        <p className="small secondary lede">
          {house
            ? "Federal earmarks by fiscal year."
            : `State projects by Budget Act year (${STATE_YEARS[0]} on) and federal earmarks by fiscal year (${FEDERAL_YEARS[0]} on).`}{" "}
          Projects in a city {d.label} shares count by the share of the city&apos;s residents who
          live here.
        </p>
        <YearChart
          rows={years}
          federalOnly={house}
          label={`Column chart of project dollars in ${d.label} by year`}
        />
        <YearTable
          rows={years}
          federalOnly={house}
          caption={`Project dollars in ${d.label} by year`}
        />
        <SourceNote state={!house} method="placing" />
      </section>

      <div className={styles.grid}>
        <section className="card" aria-labelledby="median">
          <h2 id="median" className="section-heading">
            Compared with the median district
          </h2>
          <p className="small secondary lede">
            Half of the {r.of} {CHAMBER_LABEL[d.chamber]} districts get more than the median and
            half get less. {versusMedian(d.label, r.total.amount, medians.amount)}
          </p>
          {comparisons.map((c) => (
            <div key={c.title}>
              <h3 className={`label ${styles.chartLabel}`}>{c.title}</h3>
              <BarsChart
                label={`Bar chart: ${c.title.toLowerCase()} in ${d.label} and the median district`}
                bars={[
                  { label: d.label, value: c.here, display: c.format(c.here) },
                  { label: "Median district", value: c.median, display: c.format(c.median), muted: true },
                ]}
              />
            </div>
          ))}
          <ChartTable
            caption={`${d.label} and the median ${CHAMBER_LABEL[d.chamber]} district`}
            head={["Measure", d.label, "Median district"]}
            rows={comparisons.map((c) => [
              { text: c.title },
              { text: c.format(c.here) },
              { text: c.format(c.median) },
            ])}
          />
          <SourceNote state={!house} residents method="median" />
        </section>

        <section className="card" aria-labelledby="recipient-types">
          <h2 id="recipient-types" className="section-heading">
            Who gets the money
          </h2>
          <p className="small secondary lede">
            Project dollars in {d.label} by kind of recipient, sorted by rules that read the
            recipient&apos;s name. Some projects name no recipient.
          </p>
          {types.length ? (
            <>
              <BarsChart
                label={`Bar chart of project dollars in ${d.label} by kind of recipient`}
                bars={types.map((t) => ({
                  label: RECIPIENT_TYPE_LABEL[t.type],
                  value: t.amount,
                  display: formatDollars(t.amount),
                  detail: countProjects(t.count),
                }))}
              />
              <ChartTable
                caption={`Project dollars in ${d.label} by kind of recipient`}
                head={["Recipient", "Dollars", "Projects"]}
                rows={types.map((t) => [
                  { text: RECIPIENT_TYPE_LABEL[t.type] },
                  { text: formatDollars(t.amount) },
                  { text: String(t.count) },
                ])}
              />
            </>
          ) : (
            <p className="lede">No projects are placed in {d.label}.</p>
          )}
          <SourceNote state={!house} method="recipients" />
        </section>
      </div>

      <section className="card" aria-labelledby="in-district">
        <h2 id="in-district" className="section-heading">
          Projects in {d.label}
        </h2>
        <p className="small secondary lede">
          {whole.length} projects worth {formatDollars(total(whole))} at an address in the
          district or in a place at least 90% inside it.{" "}
          <Link href={`/projects?district=${d.id}`}>Search and filter these</Link>
        </p>
        <ProjectTable list={whole} caption={`Projects in ${d.label}`} />
      </section>

      {shared.length ? (
        <section className="card" aria-labelledby="shared">
          <h2 id="shared" className="section-heading">
            In a city {d.label} shares
          </h2>
          <p className="small secondary lede">
            {shared.length} projects worth {formatDollars(total(shared))} in full. The share is the
            part of the place&apos;s residents who live in {d.label}.
          </p>
          <ProjectTable
            list={shared}
            caption={`Projects in places ${d.label} shares`}
            shareLabel={`in ${d.label}`}
          />
        </section>
      ) : null}
    </>
  );
}
