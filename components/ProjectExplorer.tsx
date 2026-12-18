"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { Row } from "@/lib/rows";
import table from "./Projects.module.css";
import styles from "./ProjectExplorer.module.css";

const PAGE = 50;
const CHAMBER_NAME: Record<string, string> = { sd: "State Senate", ad: "State Assembly", ca: "U.S. House" };

type DistrictOption = { id: string; chamber: string; label: string };

function dollars(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1).replace(/\.0$/, "")} billion`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1).replace(/\.0$/, "")} million`;
  return `$${n.toLocaleString("en-US")}`;
}

export function ProjectExplorer({ years, districts }: { years: number[]; districts: DistrictOption[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [source, setSource] = useState(params.get("source") ?? "");
  const [year, setYear] = useState(params.get("year") ?? "");
  const [district, setDistrict] = useState(params.get("district") ?? "");
  const [sort, setSort] = useState(params.get("sort") ?? "amount");
  const query = useDeferredValue(q);
  // Any change of filter goes back to the first page.
  const filterKey = [query, source, year, district, sort].join("|");
  const [paging, setPaging] = useState({ key: filterKey, page: 0 });
  const page = paging.key === filterKey ? paging.page : 0;
  const setPage = (n: number) => setPaging({ key: filterKey, page: n });

  useEffect(() => {
    fetch("/projects/rows.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setRows)
      .catch(() => setFailed(true));
  }, []);

  // Keep the address bar in step, so a filtered view can be shared.
  useEffect(() => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (source) next.set("source", source);
    if (year) next.set("year", year);
    if (district) next.set("district", district);
    if (sort !== "amount") next.set("sort", sort);
    const s = next.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }, [query, source, year, district, sort, pathname, router]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const out = rows.filter((r) => {
      if (source && r.s !== source[0]) return false;
      if (year && r.y !== Number(year)) return false;
      if (district && !r.d.includes(district)) return false;
      if (words.length) {
        const hay = `${r.t} ${r.r ?? ""} ${r.p ?? ""} ${r.m.join(" ")}`.toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    return out.sort((a, b) => (sort === "year" ? b.y - a.y || b.a - a.a : b.a - a.a));
  }, [rows, query, source, year, district, sort]);

  const sum = filtered.reduce((s, r) => s + r.a, 0);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);

  return (
    <section className="card" aria-labelledby="results-heading">
      <h2 id="results-heading" className="visually-hidden">
        Filters and results
      </h2>
      <div className={styles.filters}>
        <label className={styles.field}>
          <span className="label">Search</span>
          <input
            className={styles.input}
            type="search"
            value={q}
            placeholder="Recipient, place, project or member"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <label className={styles.field}>
          <span className="label">Source</span>
          <select className={styles.select} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">State and federal</option>
            <option value="state">State budget</option>
            <option value="federal">Federal earmarks</option>
          </select>
        </label>
        <label className={styles.field}>
          <span className="label">Year</span>
          <select className={styles.select} value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span className="label">District</span>
          <select className={styles.select} value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">All districts</option>
            {["sd", "ad", "ca"].map((c) => (
              <optgroup key={c} label={CHAMBER_NAME[c]}>
                {districts
                  .filter((d) => d.chamber === c)
                  .sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true }))
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span className="label">Sort by</span>
          <select className={styles.select} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="amount">Largest first</option>
            <option value="year">Newest first</option>
          </select>
        </label>
      </div>

      {failed ? (
        <p className={styles.summary} role="alert">
          The project list didn&apos;t load. Refresh the page to try again.
        </p>
      ) : !rows ? (
        <div aria-busy="true" aria-label="Loading projects">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={`skeleton ${styles.skelRow}`} />
          ))}
        </div>
      ) : (
        <>
          <p className={styles.summary} aria-live="polite">
            <span>
              <strong>{filtered.length.toLocaleString("en-US")}</strong>{" "}
              {filtered.length === 1 ? "project" : "projects"} worth <strong>{dollars(sum)}</strong>
              {district ? (
                <span className="small secondary">
                  {" "}
                  (full amounts of projects in places wholly or partly in the district; county-wide projects aren&apos;t included)
                </span>
              ) : null}
            </span>
          </p>
          <div className={table.tableWrap}>
            <table className={table.table}>
              <caption className="visually-hidden">Projects matching the filters</caption>
              <thead>
                <tr>
                  <th scope="col">Project</th>
                  <th scope="col" className={table.num}>
                    Year
                  </th>
                  <th scope="col" className={table.num}>
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <p className={table.projectText}>
                        <span className={styles.source}>{r.s === "s" ? "State" : "Federal"}</span>
                        {r.t}
                      </p>
                      {r.m.length ? (
                        <p className={`small ${table.meta}`}>Requested by Rep. {r.m.join(" and Rep. ")}</p>
                      ) : null}
                      <p className={`small secondary ${table.meta}`}>
                        {r.r ? <>{r.r} · </> : null}
                        {r.p ? <>{r.p}{r.l === "c" ? " (county-wide)" : ""} · </> : r.l === "n" ? <>No place named · </> : null}
                        <a href={r.u} target="_blank" rel="noopener noreferrer">
                          {r.b}
                          <span className="visually-hidden"> (opens in a new tab)</span>
                        </a>
                      </p>
                    </td>
                    <td className={table.num}>{r.s === "f" ? `FY ${r.y}` : r.y}</td>
                    <td className={table.num}>${r.a.toLocaleString("en-US")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 ? (
            <nav className={styles.pager} aria-label="Pages">
              <button
                type="button"
                className="button button-secondary"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span className="small">
                Page {page + 1} of {pages}
              </span>
              <button
                type="button"
                className="button button-secondary"
                disabled={page >= pages - 1}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </nav>
          ) : null}
        </>
      )}
    </section>
  );
}
