import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarList } from "@/components/BarList";
import { Portrait } from "@/components/Portrait";
import { ProjectTable, type TableRow } from "@/components/ProjectTable";
import { Stats } from "@/components/Stats";
import {
  CHAMBER_LABEL,
  districtById,
  districts,
  earmarks,
  members,
  TITLE,
  type ChamberKey,
} from "@/lib/data";
import { joinNames } from "@/lib/format";
import {
  byYear,
  districtRank,
  formatDollars,
  isPlaced,
  memberByBioguide,
  shareIn,
  splitScale,
  total,
} from "@/lib/stats";
import { FEDERAL_YEARS, STATE_YEARS } from "@/lib/years";
import styles from "./page.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return districts.map((d) => ({ id: d.id }));
}

/** Projects placed in a district, with the district's share of each. */
function placedIn(id: string): TableRow[] {
  const chamber = id.split("-")[0] as ChamberKey;
  const out: TableRow[] = [];
  for (const p of earmarks) {
    if (!isPlaced(p)) continue;
    const share = shareIn(p, id);
    if (share == null) continue;
    out.push({ ...p, share: share * splitScale(p.districts[chamber] ?? []) });
  }
  return out;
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
          By year
        </h2>
        {d.chamber !== "ca" ? (
          <>
            <h3 className="label lede">State budget, by Budget Act year</h3>
            <BarList
              label={`State project dollars in ${d.label} by year`}
              bars={byYear(weighted(state), STATE_YEARS)
                .reverse()
                .map((y) => ({
                  key: `s${y.year}`,
                  label: String(y.year),
                  value: y.amount,
                  display: formatDollars(y.amount),
                  detail: `${y.count} projects`,
                }))}
            />
          </>
        ) : null}
        <h3 className="label lede">Federal earmarks, by fiscal year</h3>
        <BarList
          label={`Federal earmark dollars in ${d.label} by fiscal year`}
          emptyText="No earmarks"
          bars={byYear(weighted(federal), FEDERAL_YEARS)
            .reverse()
            .map((y) => ({
              key: `f${y.year}`,
              label: `FY ${y.year}`,
              value: y.amount,
              display: formatDollars(y.amount),
              detail: `${y.count} projects`,
            }))}
        />
        <p className="small secondary lede">
          Projects in a city {d.label} shares count by the share of the city&apos;s residents who
          live here.
        </p>
      </section>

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
