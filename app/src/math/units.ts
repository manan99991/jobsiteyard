export type UnitSystem = "imperial" | "metric";

export const FT_PER_M = 3.280839895;
export const IN_PER_CM = 0.3937007874;
export const M3_PER_YD3 = 0.764554857984;
export const TONNE_PER_SHORT_TON = 0.90718474;
export const SQFT_PER_M2 = 10.7639104167;

export function lengthToFeet(value: number, units: UnitSystem): number {
  return units === "metric" ? value * FT_PER_M : value;
}

export function feetToDisplay(feet: number, units: UnitSystem): number {
  return units === "metric" ? feet / FT_PER_M : feet;
}

export function inchesToDisplay(inches: number, units: UnitSystem): number {
  return units === "metric" ? inches / IN_PER_CM : inches;
}

export function displayToInches(value: number, units: UnitSystem): number {
  return units === "metric" ? value * IN_PER_CM : value;
}

export function yd3ToDisplay(cy: number, units: UnitSystem): number {
  return units === "metric" ? cy * M3_PER_YD3 : cy;
}

export function tonsToDisplay(tons: number, units: UnitSystem): number {
  return units === "metric" ? tons * TONNE_PER_SHORT_TON : tons;
}

export function sqftToDisplay(sqft: number, units: UnitSystem): number {
  return units === "metric" ? sqft / SQFT_PER_M2 : sqft;
}

export function lengthUnit(units: UnitSystem): string {
  return units === "metric" ? "m" : "ft";
}

export function smallUnit(units: UnitSystem): string {
  return units === "metric" ? "cm" : "in";
}

export function volumeUnit(units: UnitSystem): string {
  return units === "metric" ? "m³" : "cu yd";
}

export function weightUnit(units: UnitSystem): string {
  return units === "metric" ? "t" : "tons";
}

export function areaUnit(units: UnitSystem): string {
  return units === "metric" ? "m²" : "sq ft";
}
