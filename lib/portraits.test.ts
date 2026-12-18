import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifest from "@/data/portraits.json";
import { initials } from "./portraits";

describe("portraits", () => {
  it("point at files that exist in public/", () => {
    for (const p of Object.values((manifest as { portraits: Record<string, { file: string }> }).portraits)) {
      expect(existsSync(`public${p.file}`), p.file).toBe(true);
    }
  });

  it("fall back to two initials", () => {
    expect(initials("Mark DeSaulnier")).toBe("MD");
    expect(initials("Lori D. Wilson")).toBe("LW");
    expect(initials("Juan Vargas Jr.")).toBe("JV");
    expect(initials("Cher")).toBe("C");
  });
});
