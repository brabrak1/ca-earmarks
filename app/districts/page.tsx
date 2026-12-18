import type { Metadata } from "next";
import Link from "next/link";
import { ChamberTabs } from "@/components/ChamberTabs";
import { EarmarkMap } from "@/components/EarmarkMap";
import { RankTable } from "@/components/RankTable";
import { CHAMBER_LABEL, CHAMBERS } from "@/lib/data";
import { binOf, quantileBreaks } from "@/lib/bins";
import { totalsByChamber } from "@/lib/stats";

// Step 1 preview: Assembly districts by dollars per resident. The chamber and measure
// switches, legend and tooltip come next.
const preview = totalsByChamber.ad;
const previewBreaks = quantileBreaks(preview.map((t) => t.perResident));
const previewBins = Object.fromEntries(
  preview.map((t) => [t.district.id, binOf(t.perResident, previewBreaks)]),
);

export const metadata: Metadata = {
  title: "Project dollars by district",
  description:
    "Every California State Senate, Assembly and U.S. House district ranked by the state budget projects and federal earmarks placed in it.",
};

export default function DistrictsPage() {
  return (
    <>
      <section className="card" aria-labelledby="districts-title">
        <p className="label">All districts</p>
        <h1 id="districts-title" className="page-title">
          Project dollars by district
        </h1>
        <p className="lede">
          State budget projects and federal earmarks placed in each district, from the Budget Act
          of 2017 and federal fiscal year 2022 on. A project in a city that spans several districts
          is split by where the city&apos;s residents live. County-wide projects and projects that
          name no place aren&apos;t counted. <Link href="/methodology">How projects are placed</Link>
        </p>
      </section>
      <section className="card" aria-label="Map">
        <EarmarkMap
          chamber="ad"
          bins={previewBins}
          label="Map of California Assembly districts shaded by project dollars per resident. The table below has the same figures."
        />
      </section>
      <section className="card" aria-label="Rankings">
        <ChamberTabs
          tabs={CHAMBERS.map((c) => ({
            key: c,
            label: CHAMBER_LABEL[c],
            panel: (
              <>
                {c === "ca" ? (
                  <p className="small secondary lede">
                    U.S. House districts show federal earmarks only: state projects are placed in
                    Senate and Assembly districts.
                  </p>
                ) : null}
                <RankTable chamber={c} list={totalsByChamber[c]} />
              </>
            ),
          }))}
        />
      </section>
    </>
  );
}
