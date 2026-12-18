/**
 * Portraits downloaded by scripts/sync-data.mjs into public/portraits/, 160x160 WebP.
 * State legislators are keyed by seat ("ad-12"), House members by Bioguide ID.
 */
import manifest from "@/data/portraits.json";

type Entry = { file: string; source: string };
const file = manifest as unknown as { generated: string; portraits: Record<string, Entry> };
const portraits = file.portraits;

/** When the portraits were last copied. */
export const portraitsGenerated = file.generated;

/** The served path of a person's portrait, or null to show initials. */
export function portraitFor(key: string | null | undefined): string | null {
  return key ? (portraits[key]?.file ?? null) : null;
}

/** "Mark DeSaulnier" -> "MD"; "Lori D. Wilson" -> "LW"; drops Jr., III and the like. */
export function initials(name: string): string {
  const words = name
    .replace(/,?\s+\b(Jr|Sr|II|III|IV)\.?$/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return (
    (words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "")
  ).toUpperCase();
}
