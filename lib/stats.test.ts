import { describe, expect, it } from "vitest";
import { earmarks } from "./data";
import { binOf, quantileBreaks } from "./bins";
import { recipientType } from "./recipient-types";
import { yearRows } from "./year-rows";
import {
  byAppropriationsBill,
  chamberMedians,
  districtBreakdown,
  districtRecipientTypes,
  isPlaced,
  median,
  memberTotals,
  perResident,
  recipientKey,
  splitScale,
  totalsByChamber,
  total,
} from "./stats";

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

describe("per resident", () => {
  it("divides each district's share-weighted total by its residents", () => {
    for (const c of ["sd", "ad", "ca"] as const) {
      for (const t of totalsByChamber[c]) {
        expect(t.population, t.district.id).toBeGreaterThan(0);
        expect(t.perResident).toBeCloseTo(t.amount / t.population!, 6);
      }
    }
  });

  it("is null without a population", () => {
    expect(perResident(1_000_000, null)).toBeNull();
    expect(perResident(1_000_000, 0)).toBeNull();
    expect(perResident(1_000_000, 500_000)).toBe(2);
  });
});

describe("map bins", () => {
  it("split the districts that got anything into five groups of about the same size", () => {
    const values = totalsByChamber.ad.map((t) => t.perResident);
    const breaks = quantileBreaks(values, 5);
    expect(breaks).toHaveLength(4);
    const counts = [0, 0, 0, 0, 0];
    for (const v of values) {
      const b = binOf(v, breaks);
      if (b >= 0) counts[b] += 1;
    }
    const placed = values.filter((v) => (v ?? 0) > 0).length;
    for (const n of counts) expect(n).toBeGreaterThan(placed / 5 - 4);
  });

  it("put zero and missing values in no bin", () => {
    expect(binOf(0, [1, 2])).toBe(-1);
    expect(binOf(null, [1, 2])).toBe(-1);
    expect(binOf(5, [1, 2])).toBe(2);
  });
});

describe("district breakdown", () => {
  it("adds up, year by year, to each district's share-weighted total", () => {
    const years = Array.from({ length: 30 }, (_, i) => 2000 + i);
    for (const c of ["sd", "ad", "ca"] as const) {
      for (const t of totalsByChamber[c]) {
        const b = districtBreakdown(t.district.id, years);
        const state = b.years.reduce((s, y) => s + y.state, 0);
        const federal = b.years.reduce((s, y) => s + y.federal, 0);
        expect(state, t.district.id).toBeCloseTo(t.stateAmount, 2);
        expect(federal, t.district.id).toBeCloseTo(t.federalAmount, 2);
        expect(b.recipients.length).toBeLessThanOrEqual(5);
        for (let i = 1; i < b.recipients.length; i++) {
          expect(b.recipients[i].amount).toBeLessThanOrEqual(b.recipients[i - 1].amount);
        }
      }
    }
  });
});

describe("recipient types", () => {
  it("read the kind of organization from the name", () => {
    const cases: [string | null, string][] = [
      ["City of Lemon Grove for Berry Street Park restrooms", "city"],
      ["City of Los Angeles, Council District 6", "city"],
      ["Culver City", "city"],
      ["County of San Bernardino for Ayala Park", "county"],
      ["Kings County Sheriff’s Office", "county"],
      ["Children’s Hospital of Orange County", "other"],
      ["San Diego Unified School District", "school"],
      ["San Diego Unified Port District", "special"],
      ["Contra Costa County Fire Protection District", "special"],
      ["Coastal Conservancy", "state"],
      ["Palos Verdes Peninsula Land Conservancy", "nonprofit"],
      ["Glendale College Foundation", "nonprofit"],
      ["Habitat for Humanity Riverside, Inc.", "nonprofit"],
      ["Southern California Steelhead Habitat", "other"],
      ["Yurok Tribe of California", "tribe"],
      ["Livestock Methane Reduction", "other"],
      [null, "none"],
    ];
    for (const [name, type] of cases) expect(recipientType(name), String(name)).toBe(type);
  });

  it("add up to each district's share-weighted total", () => {
    for (const c of ["sd", "ad", "ca"] as const) {
      for (const t of totalsByChamber[c]) {
        expect(total(districtRecipientTypes(t.district.id)), t.district.id).toBeCloseTo(t.amount, 2);
      }
    }
  });
});

describe("median district", () => {
  it("is the middle value, or halfway between the middle two", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it("has as many districts above it as below", () => {
    for (const c of ["sd", "ad", "ca"] as const) {
      const above = totalsByChamber[c].filter((t) => t.amount > chamberMedians[c].amount).length;
      const below = totalsByChamber[c].filter((t) => t.amount < chamberMedians[c].amount).length;
      expect(above).toBe(below);
    }
  });
});

describe("member charts", () => {
  it("add up to each member's total, by bill and by year", () => {
    for (const t of memberTotals) {
      expect(total(byAppropriationsBill(t.projects))).toBeCloseTo(t.amount, 2);
      const years = yearRows(t.projects).reduce((s, y) => s + (y.federal?.amount ?? 0), 0);
      expect(years).toBeCloseTo(t.amount, 2);
    }
  });
});

describe("year rows", () => {
  it("cover every dollar, and tell years without data from years with $0", () => {
    const rows = yearRows(earmarks);
    const sum = rows.reduce((s, y) => s + (y.state?.amount ?? 0) + (y.federal?.amount ?? 0), 0);
    expect(sum).toBeCloseTo(total(earmarks), 0);
    expect(rows.find((y) => y.year === 2019)?.federal).toBeNull();
    expect(rows.find((y) => y.year === 2025)?.federal).toEqual({ amount: 0, count: 0 });
  });
});
