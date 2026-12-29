import { SOLAR_MODELS, type SolarModel } from "../data/solar-models";

export interface SolarLoad {
  id: string;
  name: string;
  watts: number;
  hours: number;
  qty: number;
  on: boolean;
}

export interface SolarFit extends SolarModel {
  fits: boolean;
  best: boolean;
  reason: string;
}

export interface SolarResult {
  usedWh: number;
  needWh: number;
  peakW: number;
  tier: string;
  models: SolarFit[];
  best: SolarFit | null;
}

export function solarTier(need: number): string {
  if (need <= 600) return "Compact (under 600 Wh)";
  if (need <= 1300) return "1 kWh class";
  if (need <= 2500) return "2 kWh class";
  if (need <= 4500) return "4 kWh class";
  return "Expandable / stacked system";
}

export function solar(loads: SolarLoad[], models: SolarModel[] = SOLAR_MODELS): SolarResult {
  let usedWh = 0;
  let peakW = 0;
  for (const load of loads) {
    if (!load.on) continue;
    const w = load.watts || 0;
    const h = load.hours || 0;
    const q = load.qty || 1;
    usedWh += w * h * q;
    peakW += w * q;
  }
  const needWh = usedWh / 0.85;
  const fits = models.filter((m) => m.wh >= needWh && m.w >= peakW).sort((a, b) => a.wh - b.wh);
  const bestModel = fits[0] ?? null;
  const ranked = models
    .slice()
    .sort((a, b) => a.wh - b.wh)
    .map((m) => {
      const ok = m.wh >= needWh && m.w >= peakW;
      const best = bestModel !== null && m.name === bestModel.name;
      const reason = best ? "Best fit" : ok ? "Fits" : m.w < peakW ? "Output too low" : "Capacity too small";
      return { ...m, fits: ok, best, reason };
    });
  return {
    usedWh,
    needWh,
    peakW,
    tier: solarTier(needWh),
    models: ranked,
    best: ranked.find((m) => m.best) ?? null,
  };
}
