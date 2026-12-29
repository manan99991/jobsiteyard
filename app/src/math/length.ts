/** Feet / inches / fraction parsing and formatting for imperial length fields. */

const FRACTIONS: Record<string, string> = {
  "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5",
  "⅙": "1/6", "⅚": "5/6", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8",
};
const GLYPH: Record<string, string> = { "1/2": "½", "1/4": "¼", "3/4": "¾", "1/8": "⅛", "3/8": "⅜", "5/8": "⅝", "7/8": "⅞" };

export type LenBase = "ft" | "in";

/**
 * Parse a length typed as a plain number or as feet/inches/fractions, e.g. `10' 6 1/2"`, `10′6½″`, `7½`,
 * `7 3/8`, `12ft 3in`. A bare number is in the field's own unit; a bare number after feet is inches.
 * Returns the value in `base` units, or null when the text is not a valid non-negative length.
 */
export function parseLength(raw: string, base: LenBase): number | null {
  let s = String(raw ?? "").trim();
  if (s === "") return null;
  if (/^\d*\.?\d+$/.test(s) || /^\d+\.$/.test(s)) return Number(s);
  s = s.replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (c) => " " + FRACTIONS[c] + " ");
  s = s
    .replace(/[′’‘´`]/g, "'")
    .replace(/[″“”]/g, '"')
    .replace(/''/g, '"')
    .replace(/\s*(feet|foot|ft)\b\.?/gi, "'")
    .replace(/\s*(inches|inch|in)\b\.?/gi, '"')
    .replace(/[⁄∕]/g, "/")
    .replace(/-/g, " ");
  const tokens = s.match(/\d*\.?\d+\s*\/\s*\d*\.?\d+|\d*\.?\d+|['"]|\S/g);
  if (!tokens) return null;
  let feet: number | null = null;
  let inches: number | null = null;
  let acc = 0;
  let has = false;
  for (const t of tokens) {
    if (t === "'") {
      if (!has || feet !== null) return null;
      feet = acc;
      acc = 0;
      has = false;
    } else if (t === '"') {
      if (!has || inches !== null) return null;
      inches = acc;
      acc = 0;
      has = false;
    } else if (t.includes("/")) {
      const [n, d] = t.split("/").map((x) => Number(x.trim()));
      if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
      acc += n / d;
      has = true;
    } else if (/^\d*\.?\d+$/.test(t)) {
      if (has && !Number.isInteger(acc)) return null; // "1/2 3" is not a length
      if (has) return null; // two bare numbers in a row ("6 7") are ambiguous
      acc += Number(t);
      has = true;
    } else {
      return null;
    }
  }
  if (has) {
    if (feet !== null && inches === null) inches = acc;
    else if (feet === null && inches === null) return base === "ft" ? acc : acc;
    else return null;
  }
  const ft = feet ?? 0;
  const inch = inches ?? 0;
  const v = base === "ft" ? ft + inch / 12 : ft * 12 + inch;
  return Number.isFinite(v) && v >= 0 ? v : null;
}

/** Inches to the nearest 1/16 as "7½", "11⅛", "3 3/16". */
export function fracIn(inches: number, denom = 16): string {
  const neg = inches < 0;
  let x = Math.abs(inches);
  let whole = Math.floor(x + 1e-9);
  let n = Math.round((x - whole) * denom);
  if (n === denom) {
    whole += 1;
    n = 0;
  }
  let d = denom;
  while (n > 0 && n % 2 === 0 && d % 2 === 0) {
    n /= 2;
    d /= 2;
  }
  const f = n ? `${n}/${d}` : "";
  const glyph = f ? GLYPH[f] : "";
  const body = f ? (glyph ? `${whole || ""}${glyph}` : `${whole ? whole + " " : ""}${f}`) : String(whole);
  return (neg ? "-" : "") + (body || "0");
}

/** Inches to feet and inches with fractions, e.g. 13′ 11⅛″. */
export function ftInFrac(inches: number): string {
  let ft = Math.floor(inches / 12 + 1e-9);
  let rest = inches - ft * 12;
  if (Math.round(rest * 16) >= 192) {
    ft += 1;
    rest = 0;
  }
  if (ft === 0) return `${fracIn(rest)}″`;
  return `${ft}′ ${fracIn(rest)}″`;
}

export const FRACTION_KEYS = ["⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"];
