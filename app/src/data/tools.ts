export type ToolId =
  | "concrete"
  | "gravel"
  | "asphalt"
  | "dirt"
  | "mulch"
  | "stairs"
  | "roof"
  | "boardfoot"
  | "solar"
  | "software";

export interface ToolMeta {
  id: ToolId;
  name: string;
  short: string;
  blurb: string;
  category: "Materials" | "Structure" | "Planning";
  how: string;
}

export const TOOLS: ToolMeta[] = [
  {
    id: "concrete",
    name: "Concrete",
    short: "Yards, bags & cost",
    blurb: "Slabs, footings, columns and stairs",
    category: "Materials",
    how: "Volume is converted to cubic yards (27 cu ft). Waste is added, then bag counts use 0.60 cu ft per 80 lb bag and 0.45 cu ft per 60 lb bag.",
  },
  {
    id: "gravel",
    name: "Gravel",
    short: "Tons & cubic yards",
    blurb: "Base, driveways and drainage stone",
    category: "Materials",
    how: "Area × depth gives cubic yards. A compaction allowance is added, then tons = order yards × density.",
  },
  {
    id: "asphalt",
    name: "Asphalt",
    short: "Hot-mix tons",
    blurb: "Driveways, lots and patches",
    category: "Materials",
    how: "Tons = area × thickness × density ÷ 2,000, plus waste. Installed cost is area times your low/high $/sq ft.",
  },
  {
    id: "dirt",
    name: "Dirt & fill",
    short: "Haul-off or backfill",
    blurb: "Bank yards, swell and truck loads",
    category: "Materials",
    how: "Bank yards = L × W × D ÷ 27. Excavation applies swell; fill applies shrinkage, then truck loads from loose volume.",
  },
  {
    id: "mulch",
    name: "Mulch",
    short: "Yards & bags",
    blurb: "Beds, playgrounds and paths",
    category: "Materials",
    how: "Cubic yards = length × width × depth ÷ 27, plus any extra allowance. Bags are 2 or 3 cu ft.",
  },
  {
    id: "stairs",
    name: "Stair stringer",
    short: "Risers, run & length",
    blurb: "Equal risers from floor to floor",
    category: "Structure",
    how: "Risers = round(total rise ÷ target). Exact riser = total rise ÷ risers. Stringer = √(rise² + run²).",
  },
  {
    id: "roof",
    name: "Roof pitch",
    short: "Pitch, angle & rafters",
    blurb: "Rise, run, overhang and area",
    category: "Structure",
    how: "Pitch = rise ÷ run × 12. Common rafter = √(run² + rise²). Roof area = footprint × √(1 + (rise/run)²).",
  },
  {
    id: "boardfoot",
    name: "Board foot",
    short: "Lumber volume & cost",
    blurb: "Hardwood and dimensional lumber",
    category: "Structure",
    how: "Board feet = thickness (in) × width (in) × length (in) ÷ 144 × quantity. One board foot is 144 cubic inches.",
  },
  {
    id: "solar",
    name: "Solar generator",
    short: "Size a power station",
    blurb: "Watt-hours, peak load and models",
    category: "Planning",
    how: "Energy used = Σ watts × hours. Recommended capacity = energy ÷ 0.85 for inverter losses. A unit must also cover peak watts.",
  },
  {
    id: "software",
    name: "Trade software",
    short: "Match a field platform",
    blurb: "Crew size, trade and top need",
    category: "Planning",
    how: "Each platform is scored on crew size, top need and trade. The highest score is the top match — a planning guide, not a ranking.",
  },
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t])) as Record<ToolId, ToolMeta>;
