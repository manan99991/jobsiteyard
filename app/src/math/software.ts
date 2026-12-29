import { SOFTWARE, type SoftwareOption } from "../data/software";

export type Trade = "hvac" | "plumbing" | "electrical" | "cleaning" | "landscaping" | "gc" | "other";
export type Crew = "solo" | "small" | "mid" | "large";
export type Need = "schedule" | "invoice" | "allinone" | "mobile";

export interface SoftwarePick {
  trade: Trade | null;
  crew: Crew | null;
  need: Need | null;
}

export interface ScoredSoftware {
  option: SoftwareOption;
  score: number;
  rank: number;
}

export function matchSoftware(pick: SoftwarePick, catalog: SoftwareOption[] = SOFTWARE): ScoredSoftware[] {
  if (!pick.trade || !pick.crew || !pick.need) return [];
  return catalog
    .map((s) => {
      const score = (s.crew[pick.crew!] || 0) + (s.need[pick.need!] || 0) + (s.trade[pick.trade!] || 0);
      return { option: s, score, rank: 0 };
    })
    .sort((a, b) => b.score - a.score)
    .map((row, i) => ({ ...row, rank: i + 1 }));
}
