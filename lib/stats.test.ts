import { describe, expect, it } from "vitest";
import { earmarks } from "./data";
import { isPlaced, memberTotals, recipientKey, splitScale, totalsByChamber, total } from "./stats";

describe("district totals", () => {
  it("never count more than the placed dollars", () => {
    for (const chamber of ["sd", "ad", "ca"] as const) {
      const placed = total(
        earmarks.filter((p) => isPlaced(p) && (p.districts[chamber]?.length ?? 0) > 0),
      );
      const allocated = totalsByChamber[chamber].reduce((s, t) => s + t.amount, 0);
      expect(allocated).toBeLessThanOrEqual(placed * 1.001);
      expect(allocated).toBeGreaterThan(placed * 0.95);
    }
  });

  it("split each placed project into shares that add up to about 1", () => {
    for (const p of earmarks.filter(isPlaced)) {
      for (const shares of Object.values(p.districts)) {
        if (!shares?.length) continue;
        const sum = shares.reduce((s, [, x]) => s + x, 0) * splitScale(shares);
        expect(sum).toBeGreaterThan(0.9);
        expect(sum).toBeLessThan(1.1);
      }
    }
  });
});

describe("member totals", () => {
  it("cover every federal project at least once", () => {
    const counted = new Set(memberTotals.flatMap((t) => t.projects.map((p) => p.id)));
    const federal = earmarks.filter((p) => p.source === "federal" && p.requestedBy.length > 0);
    expect(counted.size).toBe(federal.length);
  });
});

describe("recipientKey", () => {
  it("merges small spelling differences", () => {
    expect(recipientKey("The City of Fresno,")).toBe(recipientKey("City of Fresno"));
  });
});
