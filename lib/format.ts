/** "2026-12-16" -> "December 16, 2026" (date-only strings, no timezone shift). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatPercent(share: number): string {
  if (share > 0 && share < 0.01) return "under 1%";
  return `${Math.round(share * 100)}%`;
}

/** Join names as "A", "A and B", "A, B and C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** "$1.2 million", "$850,000", "$3.4 billion". */
export function formatDollars(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1).replace(/\.0$/, "")} billion`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, "")} million`;
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

/** Dollars per resident: "$4.20", "$38", "$1,250". */
export function formatPerResident(n: number): string {
  if (n > 0 && n < 100) return `$${n.toFixed(2).replace(/\.00$/, "")}`;
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

/** Residents as a whole number. House estimates come apportioned, so they
 * arrive with fractions; the per-resident math keeps the unrounded figure. */
export function formatResidents(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** "1 project", "43 projects". */
export function countProjects(n: number): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? "project" : "projects"}`;
}
