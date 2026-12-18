/** The compact project rows the explorer downloads. */
export type Row = {
  id: string;
  /** s: state budget, f: federal earmark. */
  s: "s" | "f";
  y: number;
  a: number;
  t: string;
  r: string | null;
  p: string | null;
  /** Requesting members, e.g. "Mike Levin (CA-49)". */
  m: string[];
  b: string;
  u: string;
  /** District ids the project is placed in (place- or address-level only). */
  d: string[];
  /** County-wide (c) or no place found (n); placed projects leave it out. */
  l?: "c" | "n";
};
