export interface SolarModel {
  name: string;
  brand: string;
  wh: number;
  w: number;
  surge: number;
  url: string;
}

export const SOLAR_MODELS: SolarModel[] = [
  { name: "EcoFlow DELTA 2", brand: "EcoFlow", wh: 1024, w: 1800, surge: 2700, url: "https://www.ecoflow.com/us/delta-2-portable-power-station" },
  { name: "Jackery Explorer 1000 v2", brand: "Jackery", wh: 1070, w: 1500, surge: 3000, url: "https://www.jackery.com/products/jackery-explorer-1000-v2" },
  { name: "Anker SOLIX C1000 Gen 2", brand: "Anker SOLIX", wh: 1024, w: 2000, surge: 3000, url: "https://www.ankersolix.com/products/c1000-gen2" },
  { name: "BLUETTI AC180", brand: "BLUETTI", wh: 1152, w: 1800, surge: 2700, url: "https://www.bluettipower.com/products/ac180" },
  { name: "Jackery Explorer 2000 v2", brand: "Jackery", wh: 2042, w: 2200, surge: 4400, url: "https://www.jackery.com/products/jackery-explorer-2000-v2" },
  { name: "BLUETTI AC200L", brand: "BLUETTI", wh: 2048, w: 2400, surge: 3600, url: "https://www.bluettipower.com/products/ac200l-portable-power-station" },
  { name: "Anker SOLIX F3800 Plus", brand: "Anker SOLIX", wh: 3840, w: 6000, surge: 9000, url: "https://www.ankersolix.com/products/f3800-plus" },
  { name: "EcoFlow DELTA Pro 3", brand: "EcoFlow", wh: 4096, w: 4000, surge: 8000, url: "https://www.ecoflow.com/us/delta-pro-3-portable-power-station" },
];

export const DEFAULT_SOLAR_LOADS = [
  { id: "led", name: "LED work light", watts: 60, hours: 8, qty: 1, on: true },
  { id: "phone", name: "Phone / tablet charging", watts: 20, hours: 3, qty: 1, on: true },
  { id: "laptop", name: "Laptop", watts: 60, hours: 4, qty: 1, on: false },
  { id: "radio", name: "Jobsite radio", watts: 30, hours: 6, qty: 1, on: false },
  { id: "charger", name: "Cordless tool battery charger", watts: 100, hours: 2, qty: 1, on: false },
  { id: "saw", name: "Circular saw (corded)", watts: 1400, hours: 0.5, qty: 1, on: false },
  { id: "hammer", name: "Rotary hammer", watts: 800, hours: 0.5, qty: 1, on: false },
  { id: "compressor", name: "Air compressor (small)", watts: 1200, hours: 0.5, qty: 1, on: false },
  { id: "fridge", name: "Refrigerator (average draw)", watts: 150, hours: 8, qty: 1, on: false },
  { id: "fan", name: "Box fan", watts: 75, hours: 8, qty: 1, on: false },
  { id: "cpap", name: "CPAP (no humidifier)", watts: 40, hours: 8, qty: 1, on: false },
  { id: "wifi", name: "Wi-Fi router", watts: 15, hours: 8, qty: 1, on: false },
];
