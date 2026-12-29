import type { ToolId } from "./data/tools";
import type { UnitSystem } from "./math/units";

export type Appearance = "auto" | "light" | "dark";

export interface Settings {
  units: UnitSystem;
  wastePct: number;
  readyMixPrice: number;
  haptics: boolean;
  appearance: Appearance;
  favorites: ToolId[];
}

export const ALL_TOOL_IDS: ToolId[] = ["concrete", "gravel", "asphalt", "dirt", "mulch", "stairs", "roof", "boardfoot", "solar", "software"];

export interface SavedJob {
  id: string;
  toolId: ToolId;
  title: string;
  summary: string;
  detail: string;
  payload: unknown;
  folder?: string;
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
  appearance: "auto",
  favorites: ["concrete", "stairs", "roof", "gravel", "boardfoot"],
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
    appearance: s.appearance === "light" || s.appearance === "dark" ? s.appearance : "auto",
    favorites: Array.isArray(s.favorites) ? s.favorites.filter((f) => ALL_TOOL_IDS.includes(f)) : [...DEFAULT_SETTINGS.favorites],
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

export function moveSaved(id: string, folder: string | undefined): SavedJob[] {
  const items = loadSaved().map((j) => (j.id === id ? { ...j, folder: folder || undefined } : j));
  persistSaved(items);
  return items;
}

const FOLDERS_KEY = "jsy.folders.v1";

/** Project folders: ones the user created plus any still used by a saved job. */
export function loadFolders(): string[] {
  const made = readList<string>(FOLDERS_KEY).filter((f) => typeof f === "string" && f.trim());
  const used = loadSaved().map((j) => j.folder).filter((f): f is string => Boolean(f));
  return Array.from(new Set([...made, ...used]));
}

export function addFolder(name: string): void {
  const n = name.trim().slice(0, 40);
  if (!n) return;
  write(FOLDERS_KEY, Array.from(new Set([...readList<string>(FOLDERS_KEY), n])));
}

export function deleteFolder(name: string): void {
  write(FOLDERS_KEY, readList<string>(FOLDERS_KEY).filter((f) => f !== name));
  persistSaved(loadSaved().map((j) => (j.folder === name ? { ...j, folder: undefined } : j)));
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
