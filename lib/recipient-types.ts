/**
 * What kind of organization a recipient is, worked out from its name.
 *
 * To change a grouping, edit RULES: they are tried in order and the first match
 * wins. Names are matched in lower case, on the part before " for " when there is
 * one ("City of Lemon Grove for Berry Street Park" is a city). A name no rule
 * recognizes stays "Other or unclear": many state projects name a project, not an
 * organization, and guessing would overstate a group.
 */
export type RecipientType =
  | "tribe"
  | "school"
  | "special"
  | "state"
  | "county"
  | "city"
  | "nonprofit"
  | "other"
  | "none";

export const RECIPIENT_TYPE_LABEL: Record<RecipientType, string> = {
  city: "City or town",
  county: "County",
  school: "School or college",
  special: "Special district or regional agency",
  state: "State agency",
  tribe: "Tribe",
  nonprofit: "Nonprofit",
  other: "Other or unclear",
  none: "No recipient named",
};

// Listed by name so "Children's Hospital of Orange County" isn't taken for a county.
const COUNTIES =
  "alameda|alpine|amador|butte|calaveras|colusa|contra costa|del norte|el dorado|fresno|glenn|humboldt|imperial|inyo|kern|kings|lake|lassen|los angeles|madera|marin|mariposa|mendocino|merced|modoc|mono|monterey|napa|nevada|orange|placer|plumas|riverside|sacramento|san benito|san bernardino|san diego|san francisco|san joaquin|san luis obispo|san mateo|santa barbara|santa clara|santa cruz|shasta|sierra|siskiyou|solano|sonoma|stanislaus|sutter|tehama|trinity|tulare|tuolumne|ventura|yolo|yuba";

const RULES: { type: RecipientType; match: RegExp }[] = [
  // Foundations and clubs are nonprofits even when named for a school or city.
  {
    type: "nonprofit",
    match: /\b(foundation|friends of|chamber of commerce|boys (and|&) girls clubs?|ymca|ywca)\b/,
  },
  {
    type: "tribe",
    match: /\b(tribe|rancheria|band of|tribal (council|government)|indian (community|reservation))\b/,
  },
  {
    type: "school",
    match:
      /\b(school district|unified school|unified$|high school|elementary|middle school|college|colleges|university|universities|office of education|superintendent of schools|charter school|csu|cal poly)\b/,
  },
  {
    type: "state",
    match:
      /\b(state department|california department|^department of (fish and wildlife|parks and recreation|water resources|food and agriculture|general services|transportation)|california state (library|auditor|parks)|california law revision commission|california african american museum|state lands commission|wildlife conservation board|natural resources agency|caltrans|california highway patrol|judicial council|california conservation corps|military department)\b/,
  },
  // The state's own conservancies; other land conservancies are nonprofits (below).
  {
    type: "state",
    match:
      /\b(santa monica mountains|coastal|san joaquin river|delta|rivers and mountains|baldwin hills.*|san diego river|sierra nevada|tahoe|coachella valley mountains) conservancy\b/,
  },
  // Before city and county, which many of these are named for.
  {
    type: "special",
    match:
      /\b((?<!council )district(?! (attorney|\d))|authority|joint powers|council of governments|association of governments|transportation commission|rail commission|rapid transit|(transportation|transit|water|flood control|utility|utilities|development) agency|metrolink|port of)\b/,
  },
  { type: "city", match: /^(the )?(city|town|cities)( and county)? of\b/ },
  { type: "county", match: /^(the )?(county|counties) of\b/ },
  {
    type: "county",
    match: new RegExp(
      `^(the )?(${COUNTIES}) county( (sheriff|public (works|health|library|defender)|department|probation|library|office|fire department|district attorney|behavioral health|parks|board of supervisors)\\b.*)?$`,
    ),
  },
  // "Culver City", "Los Angeles City Fire Department", "Hayward Police Department".
  {
    type: "city",
    match:
      /(\b(city|town)( (police|fire|department|public|parks|housing|council|attorney)\b.*)?$)|(^[a-z ]+ police department$)|(^san francisco .*\bdepartment\b)/,
  },
  {
    type: "nonprofit",
    match:
      /\b(inc|incorporated|nonprofit|non-profit|association|society|coalition|alliance|institute|museum|conservancy|ministries|church|goodwill|salvation army|habitat for humanity|planned parenthood|food bank|rescue mission|catholic charities|jewish (family|federation)|community (clinic|development corporation|action (partnership|agency|board))|land trust|united way|legal aid|humane)\b/,
  },
];

/** The kind of recipient a name suggests; "none" when the bill or table names nobody. */
export function recipientType(name: string | null): RecipientType {
  if (!name) return "none";
  const full = name.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
  const head = full.split(" for ")[0];
  for (const text of head === full ? [full] : [head, full]) {
    const rule = RULES.find((r) => r.match.test(text));
    if (rule) return rule.type;
  }
  return "other";
}
