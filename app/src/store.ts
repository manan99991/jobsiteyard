import type { ToolId } from "./data/tools";
import type { UnitSystem } from "./math/units";

export interface Settings {
  units: UnitSystem;
  wastePct: number;
  readyMixPrice: number;
  haptics: boolean;
}

export interface SavedJob {
  id: string;
  toolId: ToolId;
  title: string;
  summary: string;
  detail: string;
  payload: unknown;
  createdAt: number;
  updatedAt: number;
}

export interface HistoryItem {
  id: string;
  toolId: ToolId;
  title: string;
  summary: string;
  at: number;
}

const SETTINGS_KEY = "jsy.settings.v1";
const SAVED_KEY = "jsy.saved.v1";
const HISTORY_KEY = "jsy.history.v1";

export const DEFAULT_SETTINGS: Settings = {
  units: "imperial",
  wastePct: 10,
  readyMixPrice: 160,
  haptics: true,
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

function readList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSettings(): Settings {
  const s = read(SETTINGS_KEY, DEFAULT_SETTINGS);
  return {
    units: s.units === "metric" ? "metric" : "imperial",
    wastePct: Number.isFinite(s.wastePct) ? s.wastePct : DEFAULT_SETTINGS.wastePct,
    readyMixPrice: Number.isFinite(s.readyMixPrice) ? s.readyMixPrice : DEFAULT_SETTINGS.readyMixPrice,
    haptics: s.haptics !== false,
  };
}

export function saveSettings(next: Settings): void {
  write(SETTINGS_KEY, next);
}

export function loadSaved(): SavedJob[] {
  return readList<SavedJob>(SAVED_KEY).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function persistSaved(items: SavedJob[]): void {
  write(SAVED_KEY, items);
}

export function upsertSaved(job: SavedJob): SavedJob[] {
  const items = loadSaved().filter((j) => j.id !== job.id);
  items.unshift(job);
  persistSaved(items);
  return items;
}

export function renameSaved(id: string, title: string): SavedJob[] {
  const items = loadSaved().map((j) => (j.id === id ? { ...j, title: title.trim() || j.title, updatedAt: Date.now() } : j));
  persistSaved(items);
  return items;
}

export function deleteSaved(id: string): SavedJob[] {
  const items = loadSaved().filter((j) => j.id !== id);
  persistSaved(items);
  return items;
}

export function loadHistory(): HistoryItem[] {
  return readList<HistoryItem>(HISTORY_KEY).sort((a, b) => b.at - a.at);
}

export function pushHistory(item: Omit<HistoryItem, "id" | "at">): HistoryItem[] {
  const next: HistoryItem = { ...item, id: crypto.randomUUID(), at: Date.now() };
  const items = [next, ...loadHistory().filter((h) => !(h.toolId === item.toolId && h.summary === item.summary))].slice(0, 50);
  write(HISTORY_KEY, items);
  return items;
}

/** Add a Recent entry, or replace the entry `replaceId` (same tool, same visit) and move it to the top. */
export function upsertHistory(item: Omit<HistoryItem, "id" | "at">, replaceId?: string | null): string {
  const id = replaceId || crypto.randomUUID();
  const next: HistoryItem = { ...item, id, at: Date.now() };
  const items = [
    next,
    ...loadHistory().filter((h) => h.id !== id && !(h.toolId === item.toolId && h.summary === item.summary)),
  ].slice(0, 50);
  write(HISTORY_KEY, items);
  return id;
}

export function clearHistory(): void {
  write(HISTORY_KEY, []);
}

export function newId(): string {
  return crypto.randomUUID();
}
