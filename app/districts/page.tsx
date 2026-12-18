import type { Metadata } from "next";
import Link from "next/link";
import { DistrictsExplorer } from "@/components/DistrictsExplorer";
import { RankTable } from "@/components/RankTable";
import { CHAMBERS, data, type ChamberKey } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { breakdowns, COMPARE_YEARS, mapDistricts } from "@/lib/map-rows";
import { totalsByChamber } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Project dollars by district",
  description:
    "A map of every California State Senate, Assembly and U.S. House district shaded by the state budget projects and federal earmarks placed in it, in total and per resident.",
};

const tables = Object.fromEntries(
  CHAMBERS.map((c) => [c, <RankTable key={c} chamber={c} list={totalsByChamber[c]} />]),
) as Record<ChamberKey, React.ReactNode>;

export default function DistrictsPage() {
  const fedYears = data.federal.years;
  return (
    <>
      <section className="card" aria-labelledby="districts-title">
        <p className="label">All districts</p>
        <h1 id="districts-title" className="page-title">
          Project dollars by district
        </h1>
        <p className="lede">
          State budget projects and federal earmarks placed in each district, from the Budget Act
          of {data.state.firstYear} and federal fiscal year {fedYears[0]} on. A project in a city
          that spans several districts is split by where the city&apos;s residents live.
          County-wide projects and projects that name no place aren&apos;t counted.{" "}
          <Link href="/methodology">How projects are placed</Link>
        </p>
      </section>
      <DistrictsExplorer
        rows={mapDistricts}
        breakdowns={breakdowns}
        years={COMPARE_YEARS}
        federalStart={fedYears[0]}
        tables={tables}
        source={
          <>
            <p>
              Sources: state Budget Acts of {data.state.firstYear} to {data.state.lastYear}, as
              amended through {formatDate(data.state.asOf)}; federal Community Project Funding
              disclosure tables, fiscal years {fedYears[0]} to {fedYears[fedYears.length - 1]}, as
              of {formatDate(data.federal.asOf)}. Residents: U.S. Census Bureau American Community
              Survey 5-year estimates. Boundaries: U.S. Census Bureau, via District Pulse.
            </p>
            <p>
              Dollars are each district&apos;s share of the projects placed in it, as in the
              rankings. <Link href="/methodology#placing">How districts are credited</Link>
            </p>
          </>
        }
      />
    </>
  );
}
