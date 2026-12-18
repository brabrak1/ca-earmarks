import { earmarks } from "@/lib/data";
import type { Row } from "@/lib/rows";
import { isPlaced } from "@/lib/stats";

export const dynamic = "force-static";

/** Every project in a compact form, built once at deploy time. */
export function GET() {
  const rows: Row[] = earmarks.map((p) => {
    const row: Row = {
      id: p.id,
      s: p.source === "state" ? "s" : "f",
      y: p.year,
      a: p.amount,
      t: p.title,
      r: p.recipient,
      p: p.place,
      m: p.requestedBy.map((m) => `${m.name} (${m.district})`),
      b: p.bill,
      u: p.url,
      d: isPlaced(p)
        ? Object.values(p.districts).flatMap((shares) => (shares ?? []).map(([id]) => id))
        : [],
    };
    if (p.level === "county") row.l = "c";
    else if (p.level === null) row.l = "n";
    return row;
  });
  return Response.json(rows);
}
