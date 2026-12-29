/** Pure calculator formulas — same math as the public website (www/assets/app.js). */

export const CUFT_PER_YD = 27;

export type ConcreteShape = "slab" | "footing" | "column" | "stairs";

export interface ConcreteInput {
  shape: ConcreteShape;
  length: number;
  width: number;
  depth: number;
  dia: number;
  height: number;
  qty: number;
  steps: number;
  riser: number;
  tread: number;
  platform: number;
  waste: number;
  price: number;
}

export interface ConcreteResult {
  cf: number;
  cy: number;
  bags80: number;
  bags60: number;
  cost: number;
}

export function concrete(o: ConcreteInput): ConcreteResult {
  let cf = 0;
  if (o.shape === "column") {
    const r = o.dia / 12 / 2;
    cf = Math.PI * r * r * o.height * Math.max(1, o.qty);
  } else if (o.shape === "stairs") {
    const n = Math.max(1, Math.round(o.steps));
    cf = o.width * (o.tread / 12) * (o.riser / 12) * n * (n + 1) / 2;
    if (o.platform > 0) cf += o.width * (o.platform / 12) * (n * o.riser / 12);
  } else {
    cf = o.length * o.width * (o.depth / 12);
  }
  cf *= 1 + (o.waste || 0) / 100;
  const cy = cf / CUFT_PER_YD;
  return {
    cf,
    cy,
    bags80: Math.ceil(cf / 0.6 - 1e-9),
    bags60: Math.ceil(cf / 0.45 - 1e-9),
    cost: cy * (o.price || 0),
  };
}

export interface GravelInput {
  length: number;
  width: number;
  depth: number;
  density: number;
  compact: number;
  price: number;
}

export interface GravelResult {
  cy: number;
  order: number;
  tons: number;
  cost: number;
}

export function gravel(o: GravelInput): GravelResult {
  const cy = (o.length * o.width * (o.depth / 12)) / CUFT_PER_YD;
  const order = cy * (1 + (o.compact || 0) / 100);
  return { cy, order, tons: order * o.density, cost: order * o.density * (o.price || 0) };
}

export interface AsphaltInput {
  length: number;
  width: number;
  depth: number;
  density: number;
  waste: number;
  low: number;
  high: number;
}

export interface AsphaltResult {
  area: number;
  tons: number;
  low: number;
  high: number;
}

export function asphalt(o: AsphaltInput): AsphaltResult {
  const area = o.length * o.width;
  let tons = (area * (o.depth / 12) * o.density) / 2000;
  tons *= 1 + (o.waste || 0) / 100;
  return { area, tons, low: area * o.low, high: area * o.high };
}

export interface RoofInput {
  rise: number;
  run: number;
  overhang: number;
  footprint: number;
}

export interface RoofResult {
  pitch: number;
  angle: number;
  common: number;
  rafter: number;
  mult: number;
  roofArea: number;
  slopeClass: string;
}

export function roof(o: RoofInput): RoofResult {
  const run = o.run || 0;
  const rise = o.rise || 0;
  const ratio = run > 0 ? rise / run : 0;
  const pitch = ratio * 12;
  const angle = (Math.atan(ratio) * 180) / Math.PI;
  const common = Math.sqrt(run * run + rise * rise);
  const mult = Math.sqrt(1 + ratio * ratio);
  const over = o.overhang || 0;
  const rafter = Math.sqrt(Math.pow(run + over, 2) + Math.pow(rise + over * ratio, 2));
  const slopeClass = pitch < 2 ? "Low slope" : pitch <= 9 ? "Conventional slope" : "Steep slope";
  return { pitch, angle, common, rafter, mult, roofArea: (o.footprint || 0) * mult, slopeClass };
}

export interface MulchInput {
  length: number;
  width: number;
  depth: number;
  waste: number;
}

export interface MulchResult {
  cf: number;
  cy: number;
  bags2: number;
  bags3: number;
}

export function mulch(o: MulchInput): MulchResult {
  let cf = o.length * o.width * (o.depth / 12);
  cf *= 1 + (o.waste || 0) / 100;
  return {
    cf,
    cy: cf / CUFT_PER_YD,
    bags2: Math.ceil(cf / 2 - 1e-9),
    bags3: Math.ceil(cf / 3 - 1e-9),
  };
}

export interface BoardFootInput {
  thick: number;
  width: number;
  length: number;
  qty: number;
  price: number;
}

export interface BoardFootResult {
  bf: number;
  cost: number;
  linFt: number;
}

export function boardfoot(o: BoardFootInput): BoardFootResult {
  const bf = o.thick * o.width * (o.length / 12) * Math.max(0, o.qty);
  return { bf, cost: bf * (o.price || 0), linFt: (o.length / 12) * o.qty };
}

export interface StairsInput {
  rise: number;
  riser: number;
  tread: number;
}

export interface StairsResult {
  risers: number;
  riserH: number;
  treads: number;
  run: number;
  stringer: number;
  angle: number;
  warnings: string[];
}

export function stairs(o: StairsInput): StairsResult {
  const total = o.rise || 0;
  const target = o.riser > 0 ? o.riser : 7.5;
  const risers = Math.max(1, Math.round(total / target));
  const rh = total / risers;
  const treads = Math.max(0, risers - 1);
  const run = treads * (o.tread || 0);
  const stringer = Math.sqrt(total * total + run * run);
  const warnings: string[] = [];
  if (rh > 7.75) warnings.push("Riser is over 7¾ in.");
  if (rh < 4 && risers > 1) warnings.push("Riser is under 4 in.");
  if ((o.tread || 0) < 10) warnings.push("Tread is under 10 in.");
  return {
    risers,
    riserH: rh,
    treads,
    run,
    stringer,
    angle: run > 0 ? (Math.atan(total / run) * 180) / Math.PI : 0,
    warnings,
  };
}

export type DirtMode = "excavation" | "fill";

export interface DirtInput {
  mode: DirtMode;
  length: number;
  width: number;
  depth: number;
  factor: number;
  swell: number;
  density: number;
  truck: number;
}

export interface DirtResult {
  bank: number;
  loose: number;
  needed: number;
  tons: number;
  loads: number;
}

export function dirt(o: DirtInput): DirtResult {
  const bank = (o.length * o.width * (o.depth / 12)) / CUFT_PER_YD;
  const f = (o.factor || 0) / 100;
  let loose: number;
  let needed: number;
  if (o.mode === "fill") {
    needed = bank / Math.max(0.05, 1 - f);
    loose = needed * (1 + (o.swell || 0) / 100);
  } else {
    loose = bank * (1 + f);
    needed = bank;
  }
  return {
    bank,
    loose,
    needed,
    tons: (o.mode === "fill" ? needed : bank) * o.density,
    loads: Math.ceil(loose / Math.max(0.1, o.truck) - 1e-9),
  };
}
