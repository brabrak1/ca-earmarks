import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectExplorer } from "@/components/ProjectExplorer";
import { districts } from "@/lib/data";
import { FEDERAL_YEARS, STATE_YEARS } from "@/lib/years";

export const metadata: Metadata = {
  title: "Search every project",
  description:
    "Search and filter every California state budget project since 2017 and every federal earmark for California since 2022, by year, district, recipient or member of Congress.",
};

const years = [...new Set([...STATE_YEARS, ...FEDERAL_YEARS])].sort((a, b) => b - a);

export default function ProjectsPage() {
  const districtOptions = districts.map((d) => ({ id: d.id, chamber: d.chamber, label: d.label }));
  return (
    <>
      <section className="card" aria-labelledby="projects-title">
        <p className="label">State and federal</p>
        <h1 id="projects-title" className="page-title">
          Search every project
        </h1>
        <p className="lede">
          Filter by year, source or district, or search for a recipient, a place, a word in the
          project or a member of Congress.
        </p>
      </section>
      <Suspense fallback={<section className="card" aria-busy="true">Loading projects…</section>}>
        <ProjectExplorer years={years} districts={districtOptions} />
      </Suspense>
    </>
  );
}
