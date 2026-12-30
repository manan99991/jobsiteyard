import { TOOLS, TOOL_BY_ID, type ToolId } from "../data/tools";
import { DEFAULT_SOLAR_LOADS } from "../data/solar-models";
import { asphalt, boardfoot, concrete, dirt, gravel, mulch, roof, stairs, type ConcreteShape, type DirtMode } from "../math/calculators";
import { fmt, ftin, money, pitchLabel } from "../math/format";
import { FRACTION_KEYS, fracIn, ftInFrac, parseLength, type LenBase } from "../math/length";
import { solar } from "../math/solar";
import { matchSoftware, type Crew, type Need, type Trade } from "../math/software";
import {
  areaUnit,
  displayToInches,
  feetToDisplay,
  inchesToDisplay,
  lengthToFeet,
  lengthUnit,
  smallUnit,
  sqftToDisplay,
  tonsToDisplay,
  weightUnit,
  yd3ToDisplay,
  type UnitSystem,
} from "../math/units";
import { adDiagnostics, hideBanner, privacyChoicesRequired, setKeyboardOpen, showCalculatorBanner, showPrivacyChoices } from "../native/ads";
import { initKeyboardWatch, isKeyboardOpen, onKeyboardChange } from "../native/keyboard";
import { otaDiagnostics } from "../native/ota";
import { maybeRequestReview, noteCompletedCalculation } from "../native/review";
import { APP_VERSION, haptic, hideKeyboard, onHardwareBack, openExternal, platform, rateApp, setChrome, sharePdf, shareText } from "../native/bridge";
import { PRIVACY_HTML, TERMS_HTML } from "../legal";
import {
  CONSENT_AGREE,
  CONSENT_SHARE,
  CONSENT_VERSION,
  JOB_TYPES,
  PRO_NOUN,
  REFERRAL_NOTICE,
  TERMS_VERSION,
  TIMINGS,
  TRADE,
  createLead,
  deleteLeadLocal,
  getLead,
  loadLeads,
  rememberedContact,
  sendLead,
  validEmail,
  validPhone,
  validZip,
  formatUsPhone,
  SUPPORT_EMAIL,
  type Lead,
} from "../leads";
import { makePdf, type PdfLine } from "../pdf";
import {
  addFolder,
  clearHistory,
  deleteFolder,
  deleteSaved,
  loadFolders,
  loadHistory,
  loadSaved,
  loadSettings,
  moveSaved,
  newId,
  upsertHistory,
  renameSaved,
  saveSettings,
  upsertSaved,
  type SavedJob,
  type Settings,
} from "../store";
import { ICONS, tile } from "./icons";

type Tab = "tools" | "saved" | "recent" | "settings";
type Screen =
  | { kind: "tab"; tab: Tab }
  | { kind: "tool"; id: ToolId; restore?: SavedJob }
  | { kind: "legal"; page: "privacy" | "terms" }
  | { kind: "quote"; toolId: ToolId; step: 1 | 2 | 3; leadId?: string }
  | { kind: "leads" };

const TABS: { id: Tab; label: string }[] = [
  { id: "tools", label: "Tools" },
  { id: "saved", label: "Saved" },
  { id: "recent", label: "Recent" },
  { id: "settings", label: "Settings" },
];

const stacks: Record<Tab, Screen[]> = {
  tools: [{ kind: "tab", tab: "tools" }],
  saved: [{ kind: "tab", tab: "saved" }],
  recent: [{ kind: "tab", tab: "recent" }],
  settings: [{ kind: "tab", tab: "settings" }],
};

const SITE_PAGES: Record<ToolId, string> = {
  concrete: "concrete-calculator",
  gravel: "gravel-calculator",
  asphalt: "asphalt-calculator",
  dirt: "dirt-calculator",
  mulch: "mulch-calculator",
  stairs: "stair-calculator",
  roof: "roof-pitch-calculator",
  boardfoot: "board-foot-calculator",
  solar: "solar-generator-picker",
  software: "trade-software-matcher",
};

const ONE_LINERS: Record<ToolId, string> = {
  concrete: "Length × width × thickness in cubic yards, plus your waste allowance.",
  gravel: "Area × depth in cubic yards, plus compaction, times material density.",
  asphalt: "Area × compacted thickness × hot-mix density, plus waste.",
  dirt: "In-ground yards adjusted for swell or shrinkage, then truck loads.",
  mulch: "Area × depth in cubic yards, plus any extra allowance.",
  stairs: "Total rise split into equal risers; run and stringer follow.",
  roof: "Rise over run gives pitch, angle and rafter length.",
  boardfoot: "Thickness × width × length ÷ 144, times quantity.",
  solar: "Daily watt-hours plus inverter losses, matched to real units.",
  software: "Scored on your trade, crew size and top need.",
};

const SHORT_NAME: Partial<Record<ToolId, string>> = { stairs: "Stairs", software: "Software", solar: "Solar" };
const LIVE_TOOLS: ToolId[] = ["solar", "software"];

let tab: Tab = "tools";
let settings: Settings = loadSettings();
let root: HTMLElement;
let toastTimer = 0;

// Session UI state
let homeCat: "All" | "Materials" | "Structure" | "Planning" = "All";
let homeQuery = "";
let favEdit = false;
let savedFolder = "";
const modes: Partial<Record<ToolId, "edit" | "result">> = {};

function current(): Screen {
  const stack = stacks[tab];
  return stack[stack.length - 1];
}

function parseHash(): void {
  const hash = (location.hash || "#/tools").replace(/^#/, "");
  const parts = hash.split("/").filter(Boolean);
  const head = parts[0] as Tab | undefined;
  if (head === "saved" || head === "recent" || head === "settings" || head === "tools") tab = head;
  else tab = "tools";
  stacks[tab] = [{ kind: "tab", tab }];
  if (tab === "tools" && parts[1] && parts[1] in TOOL_BY_ID) {
    stacks.tools.push({ kind: "tool", id: parts[1] as ToolId });
    if (parts[2] === "quote") stacks.tools.push({ kind: "quote", toolId: parts[1] as ToolId, step: 1 });
  }
  if (tab === "settings" && (parts[1] === "privacy" || parts[1] === "terms")) {
    stacks.settings.push({ kind: "legal", page: parts[1] });
  }
  if (tab === "settings" && parts[1] === "requests") stacks.settings.push({ kind: "leads" });
}

function writeHash(): void {
  const screen = current();
  let next = `#/${tab}`;
  if (screen.kind === "tool") next = `#/tools/${screen.id}`;
  if (screen.kind === "quote") next = `#/tools/${screen.toolId}/quote`;
  if (screen.kind === "legal") next = `#/${tab}/${screen.page}`;
  if (screen.kind === "leads") next = `#/settings/requests`;
  if (location.hash !== next) history.replaceState(null, "", next);
}

function toast(msg: string): void {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el?.classList.remove("show"), 2000);
}

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// ---------- theme ----------

const darkQuery = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

function isDark(): boolean {
  if (settings.appearance === "dark") return true;
  if (settings.appearance === "light") return false;
  return Boolean(darkQuery?.matches);
}

function applyTheme(): void {
  const dark = isDark();
  document.documentElement.classList.toggle("dark", dark);
  const s = current();
  const heroTop = s.kind === "tab" && s.tab === "tools";
  const bg = heroTop ? "#14171C" : dark ? "#0B0D11" : "#F6F4F0";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", bg);
  setChrome(heroTop || dark, bg).catch(() => undefined);
}

// ---------- inputs ----------

function units(): UnitSystem {
  return settings.units;
}

function inputOf(form: HTMLFormElement, name: string): HTMLInputElement | HTMLSelectElement | null {
  const el = form.elements.namedItem(name);
  return el instanceof HTMLInputElement || el instanceof HTMLSelectElement ? el : null;
}

/** Read a field: imperial length fields accept feet / inches / fractions. */
function num(form: HTMLFormElement, name: string): number | null {
  const el = inputOf(form, name);
  if (!el) return null;
  const raw = String(el.value ?? "").trim().replace(/,/g, "");
  if (raw === "") return null;
  const len = (el as HTMLElement).dataset.len as LenBase | undefined;
  const v = len && units() === "imperial" ? parseLength(raw, len) : Number(raw);
  if (v === null || !Number.isFinite(v) || v < 0) return null;
  return v;
}

let invalidLabels: string[] = [];

function requirePositive(form: HTMLFormElement, names: string[]): Record<string, number> | null {
  const out: Record<string, number> = {};
  let ok = true;
  invalidLabels = [];
  for (const name of names) {
    const v = num(form, name);
    const fieldEl = form.querySelector(`[data-field="${name}"]`);
    if (v === null || v <= 0) {
      ok = false;
      fieldEl?.classList.add("invalid");
      const lbl = fieldEl?.querySelector(".lbl")?.textContent || name;
      invalidLabels.push(lbl.toLowerCase());
    } else {
      fieldEl?.classList.remove("invalid");
      out[name] = v;
    }
  }
  return ok ? out : null;
}

function field(
  name: string,
  label: string,
  value: string | number,
  unit: string,
  opts: { optional?: boolean; len?: LenBase | null; full?: boolean; prefix?: boolean } = {},
): string {
  const len = opts.len && units() === "imperial" ? opts.len : null;
  const err = len ? "Enter a length, e.g. " + (len === "ft" ? "10′ 6½″" : "7½") : "Enter a number greater than 0";
  return `<label class="field ${opts.full ? "full" : ""}" data-field="${name}">
    <span class="lbl">${label}</span>
    <span class="input-wrap">
      ${opts.prefix && unit ? `<em class="pre">${unit}</em>` : ""}
      <input name="${name}" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false" value="${escapeHtml(String(value))}" data-optional="${opts.optional ? "1" : "0"}" ${len ? `data-len="${len}"` : ""} />
      ${unit && !opts.prefix ? `<em>${unit}</em>` : ""}
    </span>
    <small class="err">${err}</small>
  </label>`;
}

function selectField(name: string, label: string, options: { value: string; label: string }[], selected: string): string {
  return `<label class="field full" data-field="${name}">
    <span class="lbl">${label}</span>
    <span class="input-wrap select">
      <select name="${name}">${options.map((o) => `<option value="${o.value}" ${o.value === selected ? "selected" : ""}>${o.label}</option>`).join("")}</select>
    </span>
  </label>`;
}

function L(ft: number): string {
  return String(roundDisp(feetToDisplay(ft, units())));
}
function S(inches: number): string {
  return String(roundDisp(inchesToDisplay(inches, units())));
}
function roundDisp(n: number): number {
  return Math.round(n * 1000) / 1000;
}
function toFeet(v: number): number {
  return lengthToFeet(v, units());
}
function toInches(v: number): number {
  return displayToInches(v, units());
}
function volU(): string {
  return units() === "metric" ? "m³" : "yd³";
}
/** Inches (internal) shown as a length in the user's units: 13′ 11⅛″ or 4.25 m. */
function longLen(inches: number): string {
  return units() === "metric" ? `${fmt(inches / 0.3937007874 / 100, 2)} m` : ftInFrac(inches);
}
function shortLen(inches: number): string {
  return units() === "metric" ? `${fmt(inches / 0.3937007874, 1)} cm` : `${fracIn(inches)}″`;
}

// ---------- chrome ----------

function navBar(opts: { back?: string; title?: string; actions?: string; close?: boolean; cls?: string }): string {
  const left = opts.close
    ? `<button type="button" class="round-btn" data-close-quote aria-label="Close">${ICONS.x}</button>`
    : opts.back !== undefined
      ? `<button type="button" class="back-btn" data-back aria-label="Back">${ICONS.back}<span>${escapeHtml(opts.back)}</span></button>`
      : `<span></span>`;
  return `<header class="nav-bar ${opts.cls || ""}">
    <div class="nav-left">${left}</div>
    <h1 class="nav-title">${opts.title ? escapeHtml(opts.title) : ""}</h1>
    <div class="nav-actions">${opts.actions || ""}</div>
  </header>`;
}

function largeTitle(title: string, right = ""): string {
  return `<header class="large-title"><h1>${title}</h1><div class="lt-actions">${right}</div></header>`;
}

function tabBar(): string {
  return `<nav class="tabbar" id="tabbar" aria-label="Main">
    ${TABS.map((t) => {
      const on = t.id === tab;
      const icon = on && (ICONS as Record<string, string>)[t.id + "F"] ? (ICONS as Record<string, string>)[t.id + "F"] : (ICONS as Record<string, string>)[t.id];
      return `<button type="button" class="tab ${on ? "on" : ""}" data-tab="${t.id}" data-testid="tab-${t.id}" aria-current="${on ? "page" : "false"}">
        <span class="pill">${icon}</span><span class="tab-label">${t.label}</span>
      </button>`;
    }).join("")}
  </nav>`;
}

// ---------- Tools home ----------

function renderTools(): string {
  const favs = settings.favorites;
  const cats = ["All", "Materials", "Structure", "Planning"] as const;
  const favRow = favEdit
    ? TOOLS.map(
        (t) => `<button type="button" class="fav ${favs.includes(t.id) ? "picked" : "unpicked"}" data-fav-pick="${t.id}" aria-pressed="${favs.includes(t.id)}">
          ${tile(t.id, 62)}<span>${SHORT_NAME[t.id] || t.name}</span>${favs.includes(t.id) ? `<i class="fav-badge">${ICONS.check}</i>` : ""}
        </button>`,
      ).join("")
    : favs.length
      ? favs
          .map((id) => `<button type="button" class="fav" data-open-tool="${id}" data-testid="fav-${id}">${tile(id, 62)}<span>${SHORT_NAME[id] || TOOL_BY_ID[id].name}</span></button>`)
          .join("")
      : `<p class="fav-empty">Tap ☆ on a calculator to pin it here.</p>`;
  return `<div class="scroll home" data-testid="tools-screen">
      <section class="hero">
        <div class="hero-grid"></div>
        <div class="hero-tiles" aria-hidden="true">
          <span class="ht ht1">${tile("stairs", 84)}</span>
          <span class="ht ht2">${tile("concrete", 66)}</span>
          <span class="ht ht3">${tile("roof", 56)}</span>
        </div>
        <div class="hero-copy">
          <p class="cap brand">JobsiteYard</p>
          <h1>Measure once.<br />Order right.</h1>
        </div>
        <label class="search">
          ${ICONS.search}
          <input type="search" data-search placeholder="Search ${TOOLS.length} calculators" value="${escapeHtml(homeQuery)}" enterkeyhint="search" autocomplete="off" aria-label="Search calculators" />
        </label>
      </section>
      <div class="hazard"></div>
      <section class="favs" data-home-favs>
        <div class="sec-head"><h2>Favorites</h2><button type="button" class="link-btn" data-fav-edit>${favEdit ? "Done" : "Edit"}</button></div>
        <div class="fav-row ${favEdit ? "editing" : ""}">${favRow}</div>
      </section>
      <div class="chip-row" role="tablist" data-cats>
        ${cats.map((c) => `<button type="button" class="chip ${homeCat === c ? "on" : ""}" data-cat="${c}" role="tab" aria-selected="${homeCat === c}">${c === "All" ? `All ${TOOLS.length}` : c}</button>`).join("")}
      </div>
      <div class="tool-grid" data-grid>
        ${TOOLS.map(
          (t) => `<div class="tool-card" role="button" tabindex="0" data-open-tool="${t.id}" data-testid="tool-${t.id}" data-cat="${t.category}" data-search-text="${escapeHtml((t.name + " " + t.short + " " + t.blurb + " " + t.category).toLowerCase())}">
            ${tile(t.id, 58)}
            <button type="button" class="star-btn ${favs.includes(t.id) ? "on" : ""}" data-fav-toggle="${t.id}" aria-label="${favs.includes(t.id) ? "Remove from favorites" : "Add to favorites"}">${favs.includes(t.id) ? ICONS.starF : ICONS.star}</button>
            <strong>${t.name}</strong>
            <small>${t.short}</small>
          </div>`,
        ).join("")}
      </div>
      <p class="empty-search" data-empty-search hidden>No calculators match “<span></span>”.</p>
      <p class="home-foot">Estimates for planning. Confirm quantities with your supplier.</p>
    </div>`;
}

function filterHome(): void {
  const q = homeQuery.trim().toLowerCase();
  let shown = 0;
  root.querySelectorAll<HTMLElement>("[data-grid] .tool-card").forEach((card) => {
    const okCat = homeCat === "All" || card.dataset.cat === homeCat;
    const okQ = !q || (card.dataset.searchText || "").includes(q);
    card.hidden = !(okCat && okQ);
    if (!card.hidden) shown++;
  });
  const favs = root.querySelector<HTMLElement>("[data-home-favs]");
  if (favs) favs.hidden = Boolean(q);
  const empty = root.querySelector<HTMLElement>("[data-empty-search]");
  if (empty) {
    empty.hidden = shown > 0;
    const sp = empty.querySelector("span");
    if (sp) sp.textContent = homeQuery;
  }
}

// ---------- Saved ----------

function dayLabel(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(now) - start(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function renderSaved(): string {
  const all = loadSaved();
  const folders = loadFolders();
  if (savedFolder && !folders.includes(savedFolder)) savedFolder = "";
  const items = savedFolder ? all.filter((j) => j.folder === savedFolder) : all;
  const chips = `<div class="chip-row folders">
      <button type="button" class="chip ${savedFolder ? "" : "on"}" data-folder="">All <b>${all.length}</b></button>
      ${folders
        .map((f) => `<button type="button" class="chip ${savedFolder === f ? "on" : ""}" data-folder="${escapeHtml(f)}">${ICONS.folder}${escapeHtml(f)} <b>${all.filter((j) => j.folder === f).length}</b></button>`)
        .join("")}
      <button type="button" class="chip dashed" data-new-folder>${ICONS.plus}Project</button>
    </div>`;
  let body: string;
  if (all.length === 0) {
    body = `<div class="empty">${tile("concrete", 72)}<strong>No saved jobs yet</strong><p>Run a calculator, then tap Save. Jobs stay on this phone.</p></div>`;
  } else if (items.length === 0) {
    body = `<div class="empty"><strong>Nothing in “${escapeHtml(savedFolder)}” yet</strong><p>Open a saved job’s ••• menu and choose Move to project.</p>
      <button type="button" class="link-btn danger" data-delete-folder="${escapeHtml(savedFolder)}">Delete this project</button></div>`;
  } else {
    body = `<ul class="list">${items
      .map(
        (j) => `<li class="list-row" data-saved-id="${j.id}" data-testid="saved-item">
          <button type="button" class="list-main" data-open-saved="${j.id}">
            ${tile(j.toolId, 44)}
            <span class="lm-text"><strong>${escapeHtml(j.title)}</strong><small>${escapeHtml(j.summary)}</small>${j.folder && !savedFolder ? `<small class="in-folder">${ICONS.folder}${escapeHtml(j.folder)}</small>` : ""}</span>
            <span class="lm-meta">${dayLabel(j.updatedAt)}</span>
          </button>
          <button type="button" class="icon-btn" data-saved-more="${j.id}" data-testid="saved-more" aria-label="More actions for ${escapeHtml(j.title)}">${ICONS.more}</button>
        </li>`,
      )
      .join("")}</ul>
      <button type="button" class="btn dark block export" data-export>${ICONS.pdf}Export ${savedFolder ? "project" : "all"} as PDF</button>`;
  }
  return `${largeTitle("Saved")}
    <div class="scroll" data-testid="saved-screen">${chips}${body}</div>`;
}

// ---------- Recent ----------

function renderRecent(): string {
  const items = loadHistory();
  const groups: { label: string; rows: typeof items }[] = [];
  for (const h of items) {
    const label = dayLabel(h.at);
    const g = groups.find((x) => x.label === label);
    if (g) g.rows.push(h);
    else groups.push({ label, rows: [h] });
  }
  return `${largeTitle("Recent", items.length ? `<button type="button" class="link-btn" data-clear-history>Clear</button>` : "")}
    <div class="scroll" data-testid="recent-screen">
      ${
        items.length === 0
          ? `<div class="empty">${tile("stairs", 72)}<strong>No recent calculations</strong><p>Results you work out show up here automatically.</p></div>`
          : groups
              .map(
                (g) => `<h2 class="cap sec">${g.label}</h2><ul class="list">${g.rows
                  .map(
                    (h) => `<li class="list-row">
                      <button type="button" class="list-main" data-open-tool="${h.toolId}">
                        ${tile(h.toolId, 44)}
                        <span class="lm-text"><strong>${escapeHtml(h.title)}</strong><small>${escapeHtml(h.summary)}</small></span>
                        <span class="lm-meta">${new Date(h.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
                      </button>
                    </li>`,
                  )
                  .join("")}</ul>`,
              )
              .join("")
      }
    </div>`;
}

// ---------- Settings ----------

function seg2(key: string, value: string, opts: [string, string][], testid = ""): string {
  return `<div class="mini-seg" data-seg-setting="${key}" ${testid ? `data-testid="${testid}"` : ""} role="radiogroup">${opts
    .map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === value}" class="${v === value ? "on" : ""}" data-val="${v}">${l}</button>`)
    .join("")}</div>`;
}

function renderSettings(): string {
  const leads = loadLeads();
  const pending = leads.filter((l) => l.status !== "sent").length;
  const ico = (cls: string, svg: string) => `<span class="s-ico ${cls}">${svg}</span>`;
  return `${largeTitle("Settings")}
    <div class="scroll" data-testid="settings-screen">
      <h2 class="cap sec">Preferences</h2>
      <div class="list">
        <div class="setting">${ico("blue", ICONS.units)}<span>Units</span>${seg2("units", settings.units, [["imperial", "Imperial"], ["metric", "Metric"]], "setting-units")}</div>
        <div class="setting">${ico("ink", ICONS.moon)}<span>Appearance</span>${seg2("appearance", settings.appearance, [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]], "setting-appearance")}</div>
        <label class="setting">${ico("purple", ICONS.pulse)}<span>Haptics</span><input class="toggle" data-setting="haptics" data-testid="setting-haptics" type="checkbox" ${settings.haptics ? "checked" : ""} /></label>
      </div>
      <h2 class="cap sec">Calculator defaults</h2>
      <div class="list">
        <label class="setting">${ico("orange", ICONS.plus)}<span>Default waste</span><span class="s-input"><input data-setting="wastePct" data-testid="setting-waste" type="text" inputmode="decimal" value="${settings.wastePct}" /><em>%</em></span></label>
        <label class="setting">${ico("gray", ICONS.doc)}<span>Ready-mix price / yd³</span><span class="s-input"><em>$</em><input data-setting="readyMixPrice" data-testid="setting-price" type="text" inputmode="decimal" value="${settings.readyMixPrice}" /></span></label>
      </div>
      <h2 class="cap sec">Quotes</h2>
      <div class="list">
        <button type="button" class="setting link" data-open-leads data-testid="open-leads">${ico("orange", ICONS.inbox)}<span>My quote requests</span><span class="s-val">${leads.length ? (pending ? `${pending} waiting to send` : `${leads.length}`) : "None"}</span>${ICONS.chev}</button>
      </div>
      <h2 class="cap sec">Privacy &amp; legal</h2>
      <div class="list">
        <button type="button" class="setting link" data-privacy-choices data-testid="ad-privacy">${ico("gray", ICONS.shield)}<span>Ad &amp; privacy choices</span>${ICONS.chev}</button>
        <button type="button" class="setting link" data-legal="privacy">${ico("gray", ICONS.doc)}<span>Privacy policy</span>${ICONS.chev}</button>
        <button type="button" class="setting link" data-legal="terms">${ico("gray", ICONS.doc)}<span>Terms of use</span>${ICONS.chev}</button>
        <a class="setting link" href="mailto:support@jobsiteyard.com" data-testid="settings-email">${ico("green", ICONS.mail)}<span class="s-copy"><span>Contact support</span><small>support@jobsiteyard.com</small></span>${ICONS.chev}</a>
        <button type="button" class="setting link" data-rate>${ico("red", ICONS.heart)}<span>Rate the app</span>${ICONS.chev}</button>
      </div>
      <p class="foot" data-version-row>JobsiteYard <span data-testid="app-version" data-version-tap>${APP_VERSION}</span> · <a href="https://jobsiteyard.com/" data-ext="https://jobsiteyard.com/">jobsiteyard.com</a></p>
      <pre class="diag" data-testid="ad-diag" hidden></pre>
    </div>`;
}

function renderLegal(page: "privacy" | "terms"): string {
  const title = page === "privacy" ? "Privacy policy" : "Terms of use";
  const html = page === "privacy" ? PRIVACY_HTML : TERMS_HTML;
  const s = stacks[tab];
  const prev = s[s.length - 2];
  const back = prev?.kind === "quote" ? "Back" : tab === "settings" ? "Settings" : "Back";
  return `${navBar({ back, title })}<div class="scroll legal">${html}</div>`;
}

function leadStatus(l: Lead): string {
  if (l.status === "sent") return `<span class="badge green">Sent</span>`;
  if (l.status === "sending") return `<span class="badge">Sending…</span>`;
  if (l.lastError === "offline" || l.status === "queued") return `<span class="badge amber">Waiting for connection</span>`;
  return `<span class="badge red">Not sent yet — will retry</span>`;
}

function renderLeads(): string {
  const leads = loadLeads();
  return `${navBar({ back: "Settings", title: "Quote requests" })}
    <div class="scroll" data-testid="leads-screen">
      ${
        leads.length === 0
          ? `<div class="empty">${tile("concrete", 72)}<strong>No quote requests</strong><p>From any result, tap “Get quotes from local pros”.</p><p class="fine">Questions? Email <a href="mailto:support@jobsiteyard.com">support@jobsiteyard.com</a>.</p></div>`
          : `<ul class="list">${leads
              .map(
                (l) => `<li class="lead-row">
                  <div class="lead-top">${tile(l.toolId, 40)}<div><strong>${escapeHtml(l.trade)} · ${escapeHtml(l.zip)}</strong><small>${escapeHtml(l.ref)} · ${new Date(l.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small></div>${leadStatus(l)}</div>
                  <p class="lead-meta">${escapeHtml(l.jobType)} · ${escapeHtml(l.timing)}${l.consentShare ? " · shared with up to 3 pros when sent" : " · not shared with contractors"}</p>
                  <div class="lead-actions">
                    ${l.status !== "sent" ? `<button type="button" class="chip" data-lead-retry="${l.id}">Send now</button>` : ""}
                    <button type="button" class="chip" data-lead-delete-req="${l.ref}">Ask us to delete</button>
                    <button type="button" class="chip" data-lead-remove="${l.id}">Remove from phone</button>
                  </div>
                </li>`,
              )
              .join("")}</ul>
            <p class="fine">To withdraw consent or delete a request we received, tap “Ask us to delete” or email <a href="mailto:support@jobsiteyard.com">support@jobsiteyard.com</a> with the reference number. “Remove from phone” only clears this list.</p>`
      }
    </div>`;
}

// ---------- Calculators ----------

function moreGroup(title: string, html: string): string {
  return `<details class="more-fields" data-more><summary><span class="mf-text"><strong>${title}</strong><small data-more-sum></small></span>${ICONS.chev}</summary><div class="fields">${html}</div></details>`;
}

function toolShell(id: ToolId, formHtml: string, more = "", moreTitle = "More options"): string {
  const meta = TOOL_BY_ID[id];
  const fav = settings.favorites.includes(id);
  const live = LIVE_TOOLS.includes(id);
  const mode = live ? "live" : modes[id] || "edit";
  const actions = `<button type="button" class="round-btn star ${fav ? "on" : ""}" data-fav-toggle="${id}" aria-label="${fav ? "Remove from favorites" : "Add to favorites"}">${fav ? ICONS.starF : ICONS.star}</button>
    <button type="button" class="round-btn" data-info aria-label="How it works">${ICONS.info}</button>`;
  return `${navBar({ back: "Tools", actions, cls: "tool-nav" })}
    <div class="scroll tool-scroll" data-testid="tool-screen" data-tool="${id}">
      <div class="tool-head">${tile(id, 64)}<div><h1>${meta.name}</h1><p>${meta.blurb}</p></div></div>
      <form id="calc" class="calc" data-mode="${mode}" novalidate>
        <div class="summary" data-summary></div>
        <div class="result" data-testid="result-card" aria-live="polite">
          <div class="glow"></div>
          <p class="cap" data-cap>Result</p>
          <p class="result-main" data-testid="result-main"><span class="big" data-big>—</span> <span class="unit" data-unit></span></p>
          <p class="result-sub" data-sub></p>
          <div class="stats" data-stats></div>
          <p class="result-warn" data-result-warn hidden></p>
          <p class="result-error" data-result-error hidden>Check the highlighted fields.</p>
        </div>
        <div class="actions">
          <button type="button" class="btn secondary" data-save data-testid="save-btn">${ICONS.saved}Save</button>
          <button type="button" class="btn secondary" data-share-tool data-testid="share-btn">${ICONS.share}Share</button>
          <button type="button" class="btn secondary" data-pdf data-testid="pdf-btn">${ICONS.pdf}PDF</button>
        </div>
        ${id === "software" ? "" : `<button type="button" class="quote-cta" data-quote data-testid="quote-cta">
          <span class="qc-ico">${ICONS.hardhat}</span>
          <span class="qc-text"><strong>Get quotes from local pros</strong><small>Free · up to 3 ${escapeHtml(PRO_NOUN[id])} pros near you</small></span>
          ${ICONS.chev}
        </button>`}
        <div class="rows" data-rows></div>
        <div class="models" data-models></div>
        <div class="inputs" data-inputs>
          <div class="fields">${formHtml}</div>
          ${more ? moreGroup(moreTitle, more) : ""}
          ${live ? "" : `<button type="submit" class="btn primary block calc-btn" data-calc data-testid="calc-btn">See result</button>`}
        </div>
        <p class="how" data-how>${ONE_LINERS[id]} <a href="https://jobsiteyard.com/${SITE_PAGES[id]}/" data-ext="https://jobsiteyard.com/${SITE_PAGES[id]}/">How it works at jobsiteyard.com</a></p>
        <p class="feedback-line"><a href="mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`JobsiteYard feedback: ${meta.name}`)}" data-testid="result-feedback">Send feedback</a></p>
      </form>
    </div>`;
}

function segBtns(key: string, items: [string, string, string?][], selected: string): string {
  return `<div class="seg" data-seg="${key}">${items
    .map(([v, l, icon]) => `<button type="button" data-${key}="${v}" class="${v === selected ? "on" : ""}" aria-pressed="${v === selected}">${icon ? `<span class="seg-ico">${icon}</span>` : ""}<span>${l}</span></button>`)
    .join("")}</div>`;
}

function renderTool(id: ToolId, restore?: SavedJob): string {
  const u = units();
  const lu = lengthUnit(u);
  const su = smallUnit(u);
  const waste = settings.wastePct;
  const price = settings.readyMixPrice;
  const payload = (restore?.payload || {}) as Record<string, unknown>;

  if (id === "concrete") {
    const shape = (payload.shape as ConcreteShape) || "slab";
    return toolShell(
      id,
      `<div class="full">${segBtns("shape", [["slab", "Slab", ICONS.slab], ["footing", "Footing", ICONS.footing], ["column", "Column", ICONS.column], ["stairs", "Steps", ICONS.steps]], shape)}</div>
      <input type="hidden" name="shape" value="${shape}" />
      <p class="cap full sec-in">Dimensions</p>
      <div class="sub-fields full" data-shape-fields="slab footing">${field("length", "Length", L(20), lu, { len: "ft" })}${field("width", "Width", L(10), lu, { len: "ft" })}${field("depth", "Thickness", S(4), su, { len: "in" })}</div>
      <div class="sub-fields full" data-shape-fields="column" hidden>${field("dia", "Diameter", S(12), su, { len: "in" })}${field("height", "Height", L(4), lu, { len: "ft" })}${field("qty", "Quantity", 6, "")}</div>
      <div class="sub-fields full" data-shape-fields="stairs" hidden>${field("stairWidth", "Width", L(10), lu, { len: "ft" })}${field("steps", "Steps", 5, "")}${field("riser", "Riser", S(7), su, { len: "in" })}${field("tread", "Tread", S(11), su, { len: "in" })}${field("platform", "Top landing", "0", su, { optional: true, len: "in" })}</div>`,
      `${field("waste", "Extra for waste", waste, "%", { optional: true })}${field("price", "Ready-mix / yd³", price, "$", { optional: true, prefix: true })}`,
      "Waste & price",
    );
  }
  if (id === "gravel") {
    return toolShell(
      id,
      `${field("length", "Length", L(30), lu, { len: "ft" })}${field("width", "Width", L(12), lu, { len: "ft" })}${field("depth", "Depth", S(4), su, { len: "in" })}
      ${selectField("densityPreset", "Material", [
        { value: "1.4", label: "Gravel / crushed stone (~1.4 t/yd³)" },
        { value: "1.35", label: "Pea gravel (~1.35 t/yd³)" },
        { value: "1.5", label: "Crushed limestone (~1.5 t/yd³)" },
        { value: "1.25", label: "River rock (~1.25 t/yd³)" },
        { value: "custom", label: "Custom density" },
      ], "1.4")}
      <div class="sub-fields full" data-custom-dens hidden>${field("density", "Custom density", 1.4, "t/yd³")}</div>`,
      `${field("compact", "Compaction", 10, "%", { optional: true })}${field("price", "Price per ton", 45, "$", { optional: true, prefix: true })}`,
      "Compaction & price",
    );
  }
  if (id === "asphalt") {
    return toolShell(
      id,
      `${field("length", "Length", L(40), lu, { len: "ft" })}${field("width", "Width", L(12), lu, { len: "ft" })}${field("depth", "Thickness", S(3), su, { len: "in" })}`,
      `${field("density", "Density", 145, "lb/ft³")}${field("waste", "Extra for waste", 5, "%", { optional: true })}
      ${field("low", "Installed, low", 3, "$/ft²", { optional: true })}${field("high", "Installed, high", 7, "$/ft²", { optional: true })}`,
      "Density, waste & cost",
    );
  }
  if (id === "dirt") {
    return toolShell(
      id,
      `<div class="full">${segBtns("mode", [["excavation", "Excavation"], ["fill", "Fill"]], "excavation")}</div>
      <input type="hidden" name="mode" value="excavation" />
      ${field("length", "Length", L(30), lu, { len: "ft" })}${field("width", "Width", L(20), lu, { len: "ft" })}${field("depth", "Depth", S(24), su, { len: "in" })}
      ${field("factor", "Swell", 25, "%", { optional: true })}
      <div class="sub-fields full" data-fill-only hidden>${field("swell", "Swell of delivered fill", 20, "%", { optional: true })}</div>`,
      `${field("density", "Soil density (bank)", 1.3, "t/yd³")}${field("truck", "Truck capacity", 12, "yd³")}`,
      "Soil & truck",
    );
  }
  if (id === "mulch") {
    return toolShell(
      id,
      `${field("length", "Length", L(20), lu, { len: "ft" })}${field("width", "Width", L(8), lu, { len: "ft" })}${field("depth", "Depth", S(3), su, { len: "in" })}`,
      `${field("waste", "Extra allowance", 0, "%", { optional: true })}`,
      "Extra allowance",
    );
  }
  if (id === "stairs") {
    return toolShell(
      id,
      `${field("rise", "Total rise", S(105), su, { len: "in" })}${field("riser", "Target riser", S(7.5), su, { len: "in" })}${field("tread", "Tread depth", S(10), su, { len: "in" })}`,
    );
  }
  if (id === "roof") {
    return toolShell(
      id,
      `${field("rise", "Rise", S(72), su, { len: "in" })}${field("run", "Run", S(144), su, { len: "in" })}`,
      `${field("overhang", "Overhang", S(12), su, { optional: true, len: "in" })}${field("footprint", "Footprint area", u === "metric" ? roundDisp(sqftToDisplay(1500, "metric")) : 1500, areaUnit(u), { optional: true })}`,
      "Overhang & area",
    );
  }
  if (id === "boardfoot") {
    return toolShell(
      id,
      `${field("thick", "Thickness", 2, "in")}${field("width", "Width", 6, "in")}${field("length", "Length", 96, "in")}${field("qty", "Quantity", 10, "")}
      <p class="hint full">Board feet stay in inches — that is how lumber is sold.</p>`,
      `${field("price", "Price per bd ft", "4.50", "$", { optional: true, prefix: true })}`,
      "Price",
    );
  }
  if (id === "solar") {
    const rows = DEFAULT_SOLAR_LOADS.map(
      (d) => `<label class="load-row">
        <input type="checkbox" name="on-${d.id}" ${d.on ? "checked" : ""} />
        <span>${d.name}</span>
        <input name="w-${d.id}" type="text" inputmode="decimal" value="${d.watts}" aria-label="${d.name} watts" />
        <input name="h-${d.id}" type="text" inputmode="decimal" value="${d.hours}" aria-label="${d.name} hours" />
      </label>`,
    ).join("");
    return toolShell(id, `<div class="full loads"><div class="load-head"><span></span><span>Device</span><span>Watts</span><span>Hours</span></div>${rows}</div>`);
  }
  return toolShell(
    id,
    `<div class="choice-block full"><p class="cap">1 · Your trade</p><div class="chips" data-choice="trade">
      ${["hvac", "plumbing", "electrical", "cleaning", "landscaping", "gc", "other"].map((v) => `<button type="button" class="chip" data-val="${v}">${v === "gc" ? "General contractor" : v === "hvac" ? "HVAC" : v[0].toUpperCase() + v.slice(1)}</button>`).join("")}
    </div></div>
    <div class="choice-block full"><p class="cap">2 · Crew size</p><div class="chips" data-choice="crew">
      <button type="button" class="chip" data-val="solo">Just me</button><button type="button" class="chip" data-val="small">2–5</button><button type="button" class="chip" data-val="mid">6–20</button><button type="button" class="chip" data-val="large">20+</button>
    </div></div>
    <div class="choice-block full"><p class="cap">3 · Top need</p><div class="chips" data-choice="need">
      <button type="button" class="chip" data-val="schedule">Scheduling &amp; dispatch</button><button type="button" class="chip" data-val="invoice">Quoting &amp; invoicing</button><button type="button" class="chip" data-val="allinone">All-in-one</button><button type="button" class="chip" data-val="mobile">Simple mobile jobs</button>
    </div></div>
    <input type="hidden" name="trade" /><input type="hidden" name="crew" /><input type="hidden" name="need" />`,
  );
}

type View = {
  cap: string;
  big: string;
  unit: string;
  sub?: string;
  stats: [string, string][];
  rows?: [string, string][];
  warn?: string;
  chips: string[];
};

let lastShare = { title: "JobsiteYard", text: "" };
let lastSave: Omit<SavedJob, "id" | "createdAt" | "updatedAt"> | null = null;
let lastView: View | null = null;
let lastToolId: ToolId | null = null;

function setResult(v: View | null): void {
  lastView = v;
  const card = root.querySelector("[data-testid=result-card]");
  if (!card) return;
  const q = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T | null;
  const big = q("[data-big]");
  const unit = q("[data-unit]");
  const sub = q("[data-sub]");
  const capEl = q("[data-cap]");
  const stats = q("[data-stats]");
  const rows = q("[data-rows]");
  const warnEl = q("[data-result-warn]");
  const errEl = q("[data-result-error]");
  const summary = q("[data-summary]");
  const btn = q<HTMLButtonElement>("[data-calc]");
  if (!v) {
    if (big) big.textContent = "—";
    if (unit) unit.textContent = "";
    if (sub) sub.innerHTML = "";
    if (stats) stats.innerHTML = "";
    if (rows) rows.innerHTML = "";
    if (warnEl) warnEl.hidden = true;
    if (errEl) errEl.hidden = false;
    if (btn) {
      btn.disabled = true;
      btn.textContent = invalidLabels.length ? "Enter " + invalidLabels.slice(0, 2).join(" & ") : "Check the highlighted fields";
    }
    return;
  }
  if (capEl) capEl.textContent = v.cap;
  if (big) {
    big.textContent = v.big;
    big.classList.toggle("long", v.big.length > 7);
  }
  if (unit) unit.textContent = v.unit;
  if (sub) sub.innerHTML = v.sub || "";
  if (stats)
    stats.innerHTML = v.stats
      .slice(0, 3)
      .map(([k, val]) => `<div class="stat"><strong>${escapeHtml(val)}</strong><small>${escapeHtml(k)}</small></div>`)
      .join("");
  if (rows) rows.innerHTML = (v.rows || []).length ? `<div class="list kv">${(v.rows || []).map(([k, val]) => `<div class="kv-row"><span>${escapeHtml(k)}</span><strong>${escapeHtml(val)}</strong></div>`).join("")}</div>` : "";
  if (warnEl) {
    warnEl.hidden = !v.warn;
    warnEl.textContent = v.warn || "";
  }
  if (errEl) errEl.hidden = true;
  if (summary)
    summary.innerHTML =
      v.chips.map((c) => `<span class="chip static">${escapeHtml(c)}</span>`).join("") + `<button type="button" class="chip accent" data-edit data-testid="edit-inputs">Edit</button>`;
  if (btn) {
    btn.disabled = false;
    btn.textContent = `See result · ${v.big}${v.unit ? " " + v.unit : ""}`;
  }
}

// Recent gets one entry per calculator visit: written when the user leaves the calculator, or after
// 3 s idle with valid inputs, and later writes in the same visit replace that entry. The untouched
// defaults shown when a tool first opens are not recorded.
const HISTORY_IDLE_MS = 3000;
let suppressHistory = false;
let pendingHistory: { toolId: ToolId; title: string; summary: string } | null = null;
let historyTimer = 0;
let visitEntryId: string | null = null;
let visitToolId: ToolId | null = null;

function flushHistory(): void {
  window.clearTimeout(historyTimer);
  const p = pendingHistory;
  pendingHistory = null;
  if (!p) return;
  const replace = visitToolId === p.toolId ? visitEntryId : null;
  visitEntryId = upsertHistory(p, replace);
  visitToolId = p.toolId;
  // A new calculator visit with a result the user worked out counts as one completed calculation.
  if (!replace) {
    noteCompletedCalculation();
    scheduleReviewCheck();
  }
}

// Ask the store for a review once, after the 3rd completed calculation, a moment after the
// result has settled and only while the app is on screen. Never asks "do you like the app?".
let reviewTimer = 0;
function scheduleReviewCheck(): void {
  window.clearTimeout(reviewTimer);
  reviewTimer = window.setTimeout(() => {
    if (document.visibilityState === "hidden") return;
    void maybeRequestReview();
  }, 1500);
}

function dropPendingHistory(): void {
  window.clearTimeout(historyTimer);
  pendingHistory = null;
}

function record(toolId: ToolId, title: string, summary: string, detail: string, payload: unknown): void {
  lastShare = { title: `${title} — JobsiteYard`, text: `${title}\n${summary}\n${detail}\n\nWorked out with JobsiteYard · jobsiteyard.com` };
  lastSave = { toolId, title, summary, detail, payload };
  lastToolId = toolId;
  if (suppressHistory) return;
  pendingHistory = { toolId, title, summary };
  window.clearTimeout(historyTimer);
  historyTimer = window.setTimeout(flushHistory, HISTORY_IDLE_MS);
}

/** The text the user typed in a field, with its unit unless the text already carries ′ or ″. */
function shown(form: HTMLFormElement, name: string, unit: string): string {
  const raw = String(inputOf(form, name)?.value || "").trim();
  if (!unit || /['"′″]/.test(raw)) return raw;
  return unit === "$" ? "$" + raw : `${raw} ${unit}`;
}
function shownPair(form: HTMLFormElement, a: string, b: string, unit: string): string {
  const ra = String(inputOf(form, a)?.value || "").trim();
  const rb = String(inputOf(form, b)?.value || "").trim();
  if (/['"′″]/.test(ra + rb)) return `${ra} × ${rb}`;
  return `${ra} × ${rb} ${unit}`;
}

function moreSummary(form: HTMLFormElement): void {
  const sum = form.querySelector("[data-more-sum]");
  if (!sum) return;
  const parts: string[] = [];
  form.querySelectorAll<HTMLElement>("[data-more] [data-field]").forEach((f) => {
    if (f.closest("[hidden]")) return;
    const input = f.querySelector("input");
    const unitEl = f.querySelector("em");
    const lbl = f.querySelector(".lbl")?.textContent || "";
    if (!input || input.value.trim() === "") return;
    const unit = unitEl?.textContent || "";
    const val = unitEl?.classList.contains("pre") ? unit + input.value : unit === "%" ? input.value + "%" : `${input.value} ${unit}`;
    parts.push(`${lbl.toLowerCase()} ${val}`);
  });
  sum.textContent = parts.join(" · ");
}

function compute(form: HTMLFormElement, id: ToolId): void {
  const u = units();
  const lu = lengthUnit(u);
  const su = smallUnit(u);
  const fail = () => {
    setResult(null);
    lastSave = null;
    dropPendingHistory();
  };
  moreSummary(form);

  if (id === "concrete") {
    const shape = ((form.elements.namedItem("shape") as HTMLInputElement).value || "slab") as ConcreteShape;
    form.querySelectorAll<HTMLElement>("[data-shape-fields]").forEach((el) => {
      el.hidden = !(el.getAttribute("data-shape-fields") || "").split(" ").includes(shape);
    });
    const waste = num(form, "waste") ?? 0;
    const price = num(form, "price") ?? 0;
    let input;
    let chips: string[];
    const shapeName = { slab: "Slab", footing: "Footing", column: "Column", stairs: "Steps" }[shape];
    if (shape === "column") {
      const v = requirePositive(form, ["dia", "height", "qty"]);
      if (!v) return fail();
      input = { shape, length: 0, width: 0, depth: 0, dia: toInches(v.dia), height: toFeet(v.height), qty: v.qty, steps: 0, riser: 0, tread: 0, platform: 0, waste, price };
      chips = [shapeName, `⌀ ${shown(form, "dia", su)}`, shown(form, "height", lu), `× ${v.qty}`];
    } else if (shape === "stairs") {
      const v = requirePositive(form, ["stairWidth", "steps", "riser", "tread"]);
      if (!v) return fail();
      const platform = num(form, "platform") ?? 0;
      input = { shape, length: 0, width: toFeet(v.stairWidth), depth: 0, dia: 0, height: 0, qty: 1, steps: v.steps, riser: toInches(v.riser), tread: toInches(v.tread), platform: toInches(platform), waste, price };
      chips = [shapeName, `${v.steps} steps`, `${shown(form, "stairWidth", lu)} wide`];
    } else {
      const v = requirePositive(form, ["length", "width", "depth"]);
      if (!v) return fail();
      input = { shape, length: toFeet(v.length), width: toFeet(v.width), depth: toInches(v.depth), dia: 0, height: 0, qty: 1, steps: 0, riser: 0, tread: 0, platform: 0, waste, price };
      chips = [shapeName, shownPair(form, "length", "width", lu), shown(form, "depth", su)];
    }
    const r = concrete(input);
    const cy = yd3ToDisplay(r.cy, u);
    const order = u === "metric" ? Math.ceil(cy * 10 - 1e-9) / 10 : Math.ceil(r.cy * 4 - 1e-9) / 4;
    setResult({
      cap: "You need",
      big: fmt(cy, 2),
      unit: volU(),
      sub: `Order <b>${fmt(order, 2)} ${volU()}</b>${waste ? ` · incl. ${fmt(waste, 0)}% waste` : ""}`,
      stats: [
        ["80 lb bags", fmt(r.bags80, 0)],
        ["60 lb bags", fmt(r.bags60, 0)],
        ["est. ready-mix", price ? money(r.cost) : "—"],
      ],
      rows: [["Volume", `${fmt(u === "metric" ? r.cf * 0.028316846592 : r.cf, 1)} ${u === "metric" ? "m³" : "cu ft"}`]],
      chips,
    });
    record(id, "Concrete", `${fmt(r.cy, 2)} cu yd · ${fmt(r.bags80, 0)} × 80 lb bags`, `Cost ${money(r.cost)}`, input);
    return;
  }

  if (id === "gravel") {
    const preset = (form.elements.namedItem("densityPreset") as HTMLSelectElement).value;
    const customWrap = form.querySelector("[data-custom-dens]") as HTMLElement;
    customWrap.hidden = preset !== "custom";
    const v = requirePositive(form, ["length", "width", "depth"]);
    const density = preset === "custom" ? num(form, "density") : Number(preset);
    if (!v || !density) return fail();
    const input = {
      length: toFeet(v.length),
      width: toFeet(v.width),
      depth: toInches(v.depth),
      density,
      compact: num(form, "compact") ?? 0,
      price: num(form, "price") ?? 0,
    };
    const r = gravel(input);
    const matName = (form.elements.namedItem("densityPreset") as HTMLSelectElement).selectedOptions[0]?.textContent?.split(" (")[0] || "Gravel";
    setResult({
      cap: "Order",
      big: fmt(tonsToDisplay(r.tons, u), 2),
      unit: weightUnit(u),
      sub: `<b>${fmt(yd3ToDisplay(r.order, u), 2)} ${volU()}</b>${input.compact ? ` · incl. ${fmt(input.compact, 0)}% compaction` : ""}`,
      stats: [
        ["order volume", `${fmt(yd3ToDisplay(r.order, u), 2)} ${volU()}`],
        ["before compaction", `${fmt(yd3ToDisplay(r.cy, u), 2)} ${volU()}`],
        ["est. material", input.price ? money(r.cost) : "—"],
      ],
      chips: [matName, shownPair(form, "length", "width", lu), shown(form, "depth", su)],
    });
    record(id, "Gravel", `${fmt(r.tons, 2)} tons · ${fmt(r.order, 2)} cu yd`, money(r.cost), input);
    return;
  }

  if (id === "asphalt") {
    const v = requirePositive(form, ["length", "width", "depth", "density"]);
    if (!v) return fail();
    const input = {
      length: toFeet(v.length),
      width: toFeet(v.width),
      depth: toInches(v.depth),
      density: v.density,
      waste: num(form, "waste") ?? 0,
      low: num(form, "low") ?? 0,
      high: num(form, "high") ?? 0,
    };
    const r = asphalt(input);
    setResult({
      cap: "Hot-mix needed",
      big: fmt(tonsToDisplay(r.tons, u), 2),
      unit: weightUnit(u),
      sub: `<b>${fmt(sqftToDisplay(r.area, u), 0)} ${areaUnit(u)}</b> paving area${input.waste ? ` · incl. ${fmt(input.waste, 0)}% waste` : ""}`,
      stats: [
        ["paving area", `${fmt(sqftToDisplay(r.area, u), 0)} ${areaUnit(u)}`],
        ["installed, low", input.low ? money(r.low) : "—"],
        ["installed, high", input.high ? money(r.high) : "—"],
      ],
      chips: [shownPair(form, "length", "width", lu), shown(form, "depth", su)],
    });
    record(id, "Asphalt", `${fmt(r.tons, 2)} tons · ${fmt(r.area, 0)} sq ft`, `${money(r.low)} – ${money(r.high)}`, input);
    return;
  }

  if (id === "dirt") {
    const mode = ((form.elements.namedItem("mode") as HTMLInputElement).value || "excavation") as DirtMode;
    const fillOnly = form.querySelector("[data-fill-only]") as HTMLElement;
    fillOnly.hidden = mode !== "fill";
    const factorLabel = form.querySelector('[data-field="factor"] .lbl');
    if (factorLabel) factorLabel.textContent = mode === "fill" ? "Shrinkage" : "Swell";
    const v = requirePositive(form, ["length", "width", "depth", "density", "truck"]);
    if (!v) return fail();
    const input = {
      mode,
      length: toFeet(v.length),
      width: toFeet(v.width),
      depth: toInches(v.depth),
      factor: num(form, "factor") ?? 0,
      swell: num(form, "swell") ?? 0,
      density: v.density,
      truck: v.truck,
    };
    const r = dirt(input);
    setResult({
      cap: mode === "fill" ? "Loose fill to order" : "Loose yards to haul",
      big: fmt(yd3ToDisplay(r.loose, u), 2),
      unit: volU(),
      sub: `<b>${r.loads} truck load${r.loads === 1 ? "" : "s"}</b> · ${fmt(tonsToDisplay(r.tons, u), 1)} ${weightUnit(u)}`,
      stats: [
        [mode === "fill" ? "compacted fill" : "bank (in-ground)", `${fmt(yd3ToDisplay(r.bank, u), 2)} ${volU()}`],
        [mode === "fill" ? "bank yards to buy" : "bank yards removed", `${fmt(yd3ToDisplay(r.needed, u), 2)} ${volU()}`],
        ["truck loads", String(r.loads)],
      ],
      rows: [["Weight", `${fmt(tonsToDisplay(r.tons, u), 1)} ${weightUnit(u)}`]],
      chips: [mode === "fill" ? "Fill" : "Excavation", shownPair(form, "length", "width", lu), shown(form, "depth", su)],
    });
    record(id, "Dirt & fill", `${fmt(r.loose, 2)} cu yd loose · ${r.loads} loads`, `${fmt(r.tons, 1)} tons`, input);
    return;
  }

  if (id === "mulch") {
    const v = requirePositive(form, ["length", "width", "depth"]);
    if (!v) return fail();
    const input = { length: toFeet(v.length), width: toFeet(v.width), depth: toInches(v.depth), waste: num(form, "waste") ?? 0 };
    const r = mulch(input);
    const cfDisp = `${fmt(u === "metric" ? r.cf * 0.028316846592 : r.cf, 1)} ${u === "metric" ? "m³" : "cu ft"}`;
    setResult({
      cap: "You need",
      big: fmt(yd3ToDisplay(r.cy, u), 2),
      unit: volU(),
      sub: `<b>${cfDisp}</b>${input.waste ? ` · incl. ${fmt(input.waste, 0)}% extra` : ""}`,
      stats: [
        ["2 cu ft bags", fmt(r.bags2, 0)],
        ["3 cu ft bags", fmt(r.bags3, 0)],
        ["volume", cfDisp],
      ],
      chips: [shownPair(form, "length", "width", lu), shown(form, "depth", su)],
    });
    record(id, "Mulch", `${fmt(r.cy, 2)} cu yd · ${fmt(r.bags2, 0)} × 2 cu ft bags`, "", input);
    return;
  }

  if (id === "stairs") {
    const v = requirePositive(form, ["rise", "riser", "tread"]);
    if (!v) return fail();
    const input = { rise: toInches(v.rise), riser: toInches(v.riser), tread: toInches(v.tread) };
    const r = stairs(input);
    const warn = r.warnings.length ? r.warnings.join(" ") + " IRC residential stairs: max 7¾ in. riser, min 10 in. tread." : "";
    setResult({
      cap: "Stair layout",
      big: String(r.risers),
      unit: "risers",
      sub: `Each riser <b>${shortLen(r.riserH)}</b> · ${r.treads} treads @ ${shortLen(input.tread)}`,
      stats: [
        ["stringer length", longLen(r.stringer)],
        ["total run", longLen(r.run)],
        ["stair angle", `${fmt(r.angle, 1)}°`],
      ],
      rows: [
        ["Exact riser height", `${fmt(inchesToDisplay(r.riserH, u), 3)} ${su}`],
        ["Treads", String(r.treads)],
      ],
      warn,
      chips: [`Rise ${shown(form, "rise", su)}`, `Tread ${shown(form, "tread", su)}`],
    });
    record(id, "Stair stringer", `${r.risers} risers · ${fmt(r.riserH, 3)} in`, ftin(r.stringer), input);
    return;
  }

  if (id === "roof") {
    const v = requirePositive(form, ["rise", "run"]);
    if (!v) return fail();
    const footprintDisp = num(form, "footprint") ?? 0;
    const footprint = u === "metric" ? footprintDisp * 10.7639104167 : footprintDisp;
    const input = { rise: toInches(v.rise), run: toInches(v.run), overhang: toInches(num(form, "overhang") ?? 0), footprint };
    const r = roof(input);
    const rows: [string, string][] = [["Roof area multiplier", fmt(r.mult, 3)]];
    if (footprint) rows.push(["Est. roof surface area", `${fmt(sqftToDisplay(r.roofArea, u), 0)} ${areaUnit(u)}`]);
    setResult({
      cap: "Roof pitch",
      big: pitchLabel(r.pitch),
      unit: "/ 12",
      sub: `<b>${fmt(r.angle, 1)}°</b> · ${escapeHtml(r.slopeClass)}`,
      stats: [
        ["roof angle", `${fmt(r.angle, 1)}°`],
        ["common rafter", longLen(r.common)],
        ["with overhang", longLen(r.rafter)],
      ],
      rows,
      chips: [`Rise ${shown(form, "rise", su)}`, `Run ${shown(form, "run", su)}`],
    });
    record(id, "Roof pitch", `${pitchLabel(r.pitch)}:12 · ${fmt(r.angle, 1)}°`, r.slopeClass, input);
    return;
  }

  if (id === "boardfoot") {
    const v = requirePositive(form, ["thick", "width", "length", "qty"]);
    if (!v) return fail();
    const input = { thick: v.thick, width: v.width, length: v.length, qty: v.qty, price: num(form, "price") ?? 0 };
    const r = boardfoot(input);
    setResult({
      cap: "Total lumber",
      big: fmt(r.bf, 2),
      unit: "bd ft",
      sub: `<b>${fmt(input.qty, 0)} boards</b> · ${fmt(r.linFt, 1)} lin ft`,
      stats: [
        ["est. cost", input.price ? money(r.cost) : "—"],
        ["linear feet", fmt(r.linFt, 1)],
        ["bd ft per board", fmt(r.bf / input.qty, 2)],
      ],
      chips: [`${v.thick} × ${v.width} in`, `${v.length} in long`, `× ${v.qty}`],
    });
    record(id, "Board foot", `${fmt(r.bf, 2)} bd ft · ${money(r.cost)}`, `${fmt(r.linFt, 1)} lin ft`, input);
    return;
  }

  if (id === "solar") {
    const loads = DEFAULT_SOLAR_LOADS.map((d) => ({
      ...d,
      on: (form.elements.namedItem(`on-${d.id}`) as HTMLInputElement).checked,
      watts: Number((form.elements.namedItem(`w-${d.id}`) as HTMLInputElement).value) || 0,
      hours: Number((form.elements.namedItem(`h-${d.id}`) as HTMLInputElement).value) || 0,
    }));
    const r = solar(loads);
    setResult({
      cap: "Recommended capacity",
      big: fmt(r.needWh, 0),
      unit: "Wh",
      sub: r.best ? `Best fit: <b>${escapeHtml(r.best.name)}</b>` : escapeHtml(r.tier),
      stats: [
        ["energy used", `${fmt(r.usedWh, 0)} Wh`],
        ["peak load", `${fmt(r.peakW, 0)} W`],
        ["size tier", r.tier],
      ],
      chips: [`${loads.filter((l) => l.on).length} devices`],
    });
    const models = form.querySelector("[data-models]");
    if (models) {
      models.innerHTML = r.models
        .map(
          (m) => `<article class="model ${m.best ? "best" : ""}">
            <div class="model-top"><h3>${m.name}</h3><span class="tag">${m.reason}</span></div>
            <p>${m.wh.toLocaleString()} Wh · ${m.w.toLocaleString()} W AC · ${m.surge.toLocaleString()} W surge</p>
            <button type="button" class="link-btn" data-ext="${m.url}">View on ${m.brand}</button>
          </article>`,
        )
        .join("");
    }
    record(id, "Solar generator", `${fmt(r.needWh, 0)} Wh · ${r.best ? r.best.name : r.tier}`, r.tier, loads);
    return;
  }

  const trade = ((form.elements.namedItem("trade") as HTMLInputElement).value || null) as Trade | null;
  const crew = ((form.elements.namedItem("crew") as HTMLInputElement).value || null) as Crew | null;
  const need = ((form.elements.namedItem("need") as HTMLInputElement).value || null) as Need | null;
  const scored = matchSoftware({ trade, crew, need });
  const models = form.querySelector("[data-models]");
  if (!scored.length) {
    setResult({ cap: "Top match", big: "Answer all 3", unit: "", sub: "Pick your trade, crew size and top need.", stats: [], chips: [] });
    if (models) models.innerHTML = "";
    lastSave = null;
    return;
  }
  setResult({ cap: "Top match", big: scored[0].option.name, unit: "", sub: escapeHtml(scored[0].option.why), stats: [], chips: [] });
  if (models) {
    models.innerHTML = scored
      .map(
        (s) => `<article class="model ${s.rank === 1 ? "best" : ""}">
          <div class="model-top"><h3>${s.option.name}</h3><span class="tag">${s.rank === 1 ? "Top match" : "#" + s.rank}</span></div>
          <p>${s.option.why}</p>
          <button type="button" class="link-btn" data-ext="${s.option.url}">Visit ${s.option.name}</button>
        </article>`,
      )
      .join("");
  }
  record(id, "Trade software", scored[0].option.name, scored.map((s) => s.option.name).join(", "), { trade, crew, need });
}

// In-progress values per calculator, kept for the app session, so going back to a calculator (after
// switching tabs or reopening it) shows the last entered values instead of the defaults.
type Draft = Record<string, string | boolean>;
const drafts: Partial<Record<ToolId, Draft>> = {};

function saveDraft(form: HTMLFormElement, id: ToolId): void {
  const d: Draft = {};
  for (const el of Array.from(form.elements)) {
    const i = el as HTMLInputElement;
    if (!i.name) continue;
    d[i.name] = i.type === "checkbox" ? i.checked : i.value;
  }
  drafts[id] = d;
  const screen = current();
  if (screen.kind === "tool" && screen.id === id && screen.restore) delete screen.restore;
}

function applyDraft(form: HTMLFormElement, id: ToolId): void {
  const d = drafts[id];
  if (!d) return;
  for (const [name, v] of Object.entries(d)) {
    const el = form.elements.namedItem(name);
    if (!el || !(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) continue;
    if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = Boolean(v);
    else el.value = String(v);
  }
  form.querySelectorAll<HTMLElement>("[data-shape]").forEach((b) => b.classList.toggle("on", b.dataset.shape === d.shape));
  form.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === d.mode));
  form.querySelectorAll<HTMLElement>("[data-choice]").forEach((g) => {
    const key = g.dataset.choice!;
    g.querySelectorAll<HTMLElement>("button").forEach((b) => b.classList.toggle("on", b.dataset.val === d[key]));
  });
}

function setMode(form: HTMLFormElement, id: ToolId, mode: "edit" | "result"): void {
  if (LIVE_TOOLS.includes(id)) return;
  modes[id] = mode;
  form.dataset.mode = mode;
  const sc = root.querySelector(".tool-scroll");
  if (sc) sc.scrollTop = 0;
}

function restoreFromSaved(form: HTMLFormElement, job: SavedJob): void {
  const p = (job.payload || {}) as Record<string, unknown>;
  const set = (name: string, v: unknown) => {
    const el = inputOf(form, name);
    if (el && v !== undefined && v !== null && v !== "") el.value = String(v);
  };
  const lenFt = (v: unknown) => (typeof v === "number" ? L(v) : undefined);
  const lenIn = (v: unknown) => (typeof v === "number" ? S(v) : undefined);
  switch (job.toolId) {
    case "concrete":
      set("shape", p.shape);
      form.querySelectorAll<HTMLElement>("[data-shape]").forEach((b) => b.classList.toggle("on", b.dataset.shape === p.shape));
      if (p.shape === "column") {
        set("dia", lenIn(p.dia));
        set("height", lenFt(p.height));
        set("qty", p.qty);
      } else if (p.shape === "stairs") {
        set("stairWidth", lenFt(p.width));
        set("steps", p.steps);
        set("riser", lenIn(p.riser));
        set("tread", lenIn(p.tread));
        set("platform", lenIn(p.platform));
      } else {
        set("length", lenFt(p.length));
        set("width", lenFt(p.width));
        set("depth", lenIn(p.depth));
      }
      set("waste", p.waste);
      set("price", p.price);
      break;
    case "gravel":
    case "asphalt":
    case "mulch":
    case "dirt":
      set("length", lenFt(p.length));
      set("width", lenFt(p.width));
      set("depth", lenIn(p.depth));
      for (const k of ["compact", "price", "density", "waste", "low", "high", "factor", "swell", "truck"]) set(k, p[k]);
      if (job.toolId === "gravel") {
        const sel = inputOf(form, "densityPreset") as HTMLSelectElement | null;
        if (sel) {
          const match = Array.from(sel.options).find((o) => Number(o.value) === p.density);
          sel.value = match ? match.value : "custom";
        }
      }
      if (job.toolId === "dirt") {
        set("mode", p.mode);
        form.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === p.mode));
        set("factor", p.factor);
      }
      break;
    case "stairs":
      set("rise", lenIn(p.rise));
      set("riser", lenIn(p.riser));
      set("tread", lenIn(p.tread));
      break;
    case "roof":
      set("rise", lenIn(p.rise));
      set("run", lenIn(p.run));
      set("overhang", lenIn(p.overhang));
      if (typeof p.footprint === "number") set("footprint", units() === "metric" ? roundDisp(sqftToDisplay(p.footprint, "metric")) : p.footprint);
      break;
    case "boardfoot":
      for (const k of ["thick", "width", "length", "qty", "price"]) set(k, p[k]);
      break;
    case "solar":
      if (Array.isArray(job.payload)) {
        for (const l of job.payload as { id: string; on: boolean; watts: number; hours: number }[]) {
          const on = form.elements.namedItem(`on-${l.id}`) as HTMLInputElement | null;
          if (on) on.checked = l.on;
          set(`w-${l.id}`, l.watts);
          set(`h-${l.id}`, l.hours);
        }
      }
      break;
    case "software":
      for (const k of ["trade", "crew", "need"]) {
        set(k, p[k]);
        form.querySelectorAll<HTMLElement>(`[data-choice="${k}"] button`).forEach((b) => b.classList.toggle("on", b.dataset.val === p[k]));
      }
      break;
  }
}

function bindTool(id: ToolId, restore?: SavedJob): void {
  const form = root.querySelector("#calc") as HTMLFormElement | null;
  if (!form) return;
  if (restore) {
    restoreFromSaved(form, restore);
    if (!LIVE_TOOLS.includes(id)) {
      modes[id] = "result";
      form.dataset.mode = "result";
    }
  } else applyDraft(form, id);
  const run = () => {
    compute(form, id);
    if (!suppressHistory) saveDraft(form, id);
  };
  const showResult = () => {
    run();
    if (lastView) {
      hideKeyboard();
      setMode(form, id, "result");
      haptic("light");
    }
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    showResult();
  });
  form.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if ((e.key === "Enter" || e.keyCode === 13) && t instanceof HTMLInputElement) {
      e.preventDefault();
      t.blur();
      run();
    }
  });
  form.addEventListener("input", run);
  form.addEventListener("change", run);
  form.addEventListener("click", (e) => {
    const t = (e.target as HTMLElement).closest("[data-edit]");
    if (t) {
      setMode(form, id, "edit");
      haptic("light");
    }
  });
  form.querySelectorAll("[data-shape]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const shape = (btn as HTMLElement).dataset.shape!;
      (form.elements.namedItem("shape") as HTMLInputElement).value = shape;
      form.querySelectorAll("[data-shape]").forEach((b) => b.classList.toggle("on", b === btn));
      haptic("light");
      run();
    });
  });
  form.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = (btn as HTMLElement).dataset.mode!;
      (form.elements.namedItem("mode") as HTMLInputElement).value = mode;
      form.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("on", b === btn));
      const factor = form.elements.namedItem("factor") as HTMLInputElement;
      if (factor) factor.value = mode === "fill" ? "15" : "25";
      haptic("light");
      run();
    });
  });
  form.querySelectorAll("[data-choice]").forEach((group) => {
    group.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = (group as HTMLElement).dataset.choice!;
        (form.elements.namedItem(key) as HTMLInputElement).value = (btn as HTMLElement).dataset.val!;
        group.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === btn));
        haptic("light");
        run();
      });
    });
  });
  suppressHistory = true;
  try {
    run();
  } finally {
    suppressHistory = false;
  }
  if (form.dataset.mode === "result" && !lastView) form.dataset.mode = "edit";
}

// ---------- Get quotes flow ----------

type QuoteDraft = {
  toolId: ToolId;
  estimate: string;
  jobType: string;
  zip: string;
  timing: string;
  notes: string;
  name: string;
  phone: string;
  email: string;
  contactBy: string[];
  agree: boolean;
  share: boolean;
};
let quote: QuoteDraft | null = null;

function startQuote(id: ToolId): void {
  const remembered = rememberedContact();
  const estimate = lastSave && lastToolId === id ? lastSave.summary : "";
  if (!quote || quote.toolId !== id) {
    quote = {
      toolId: id,
      estimate,
      jobType: "",
      zip: remembered.zip,
      timing: "",
      notes: "",
      name: remembered.name,
      phone: remembered.phone,
      email: remembered.email,
      contactBy: ["Call", "Text"],
      agree: false,
      share: false,
    };
  } else {
    quote.estimate = estimate;
    quote.agree = false;
    quote.share = false;
  }
  push({ kind: "quote", toolId: id, step: 1 });
}

function stepper(n: number): string {
  return `<div class="stepper">${["Project", "Contact", "Done"]
    .map((s, i) => `<div class="${i < n ? "on" : ""}"><i></i><span>${i + 1} · ${s}</span></div>`)
    .join("")}</div>`;
}

function chipGroup(key: string, options: string[], selected: string[] | string, multi = false): string {
  const sel = Array.isArray(selected) ? selected : [selected];
  return `<div class="chips" data-q-chips="${key}" data-multi="${multi ? 1 : 0}" role="${multi ? "group" : "radiogroup"}">${options
    .map((o) => `<button type="button" class="chip ${sel.includes(o) ? "on" : ""}" role="${multi ? "checkbox" : "radio"}" aria-checked="${sel.includes(o)}" data-val="${escapeHtml(o)}">${escapeHtml(o)}</button>`)
    .join("")}</div>`;
}

function quoteValid1(q: QuoteDraft): boolean {
  return Boolean(q.jobType && q.timing && validZip(q.zip));
}

function supportMailto(lead: Lead | null): string {
  const subject = "JobsiteYard quote request" + (lead?.ref ? " " + lead.ref : "");
  const lines = lead
    ? [
        "Reference: " + lead.ref,
        "Trade: " + lead.trade,
        "Job type: " + lead.jobType,
        "Estimate: " + lead.estimate,
        "ZIP: " + lead.zip,
        "Timing: " + lead.timing,
        "Name: " + lead.name,
        "Phone: " + lead.phone,
        "Email: " + lead.email,
        "Notes: " + (lead.notes || ""),
      ]
    : [];
  return "mailto:" + SUPPORT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
}

function quoteContactValid(q: QuoteDraft): string {
  if (!q.name.trim()) return "Enter your name";
  if (!q.contactBy.length) return "Pick how pros can reach you";
  if (!q.phone.trim()) return "Enter your phone number";
  if (!validPhone(q.phone)) return "Enter a 10-digit US phone number";
  if (!q.email.trim()) return "Enter your email address";
  if (!validEmail(q.email)) return "Enter a valid email address";
  return "";
}

function renderQuote(s: { toolId: ToolId; step: 1 | 2 | 3; leadId?: string }): string {
  const q = quote;
  const meta = TOOL_BY_ID[s.toolId];
  const top = navBar({ close: true, title: "Get local quotes", cls: "sheet-nav" });
  if (s.step === 3) {
    const lead = s.leadId ? getLead(s.leadId) : null;
    const sent = lead?.status === "sent";
    const head = sent
      ? `<div class="done-badge ok">${ICONS.check}</div><h1>Request sent</h1><p class="lede">We got your ${escapeHtml(meta.name.toLowerCase())} request for ZIP ${escapeHtml(lead?.zip || "")}.</p>`
      : `<div class="done-badge wait">${ICONS.inbox}</div><h1>Saved — not sent yet</h1><p class="lede">${
          lead?.lastError === "offline" || navigator.onLine === false
            ? "You’re offline. Your request is saved on this phone and will send automatically when you’re back online."
            : `We couldn’t reach our server just now. Your request is saved on this phone and we’ll keep retrying. You can also tap Send now in Settings → My quote requests. You can also email <a href="${escapeHtml(supportMailto(lead))}">${SUPPORT_EMAIL}</a>.`
        } Nothing is shared until it sends.</p>`;
    return `<div class="quote-screen done" data-testid="quote-done" data-status="${lead?.status || ""}">
      ${top}
      <div class="scroll">
        <div class="done-head">${head}<span class="chip static">Ref ${escapeHtml(lead?.ref || "")}</span></div>
        <div class="list steps">
          <div class="step-row"><span class="dot ${sent ? "ok" : ""}">${sent ? ICONS.check : "1"}</span><div><strong>${sent ? "Request received" : "Waiting to send"}</strong><small>${sent ? "We saved your details" : "Sends automatically"}</small></div></div>
          <div class="step-row"><span class="dot">2</span><div><strong>We look for local pros</strong><small>${lead?.consentShare ? "Up to 3 independent contractors near you" : "Not shared — you didn’t opt in"}</small></div></div>
          <div class="step-row"><span class="dot">3</span><div><strong>If matched, pros contact you</strong><small>Often within 1–2 business days. You compare and hire directly.</small></div></div>
        </div>
        <p class="fine center">We can’t guarantee a contractor will respond or be available. Pros are independent businesses — check license, insurance and reviews before hiring. JobsiteYard isn’t responsible for any work.</p>
        ${lead?.email ? `<p class="fine center">A copy is on its way to <a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a> once it sends.</p>` : ""}
      </div>
      <div class="sheet-foot">
        <button type="button" class="btn dark block" data-quote-close data-testid="quote-back-calc">Back to calculator</button>
        <button type="button" class="btn ghost block" data-quote-requests>View my requests</button>
      </div>
    </div>`;
  }
  if (!q) return `${top}<div class="scroll"><p class="lede">Start from a calculator result.</p></div>`;
  if (s.step === 1) {
    return `<div class="quote-screen" data-testid="quote-step1">
      ${top}
      ${stepper(1)}
      <div class="scroll">
        <div class="proj-card">${tile(s.toolId, 48)}<div><strong>${escapeHtml(meta.name)}</strong><small>${escapeHtml(q.estimate || meta.short)}</small></div><button type="button" class="link-btn" data-back>Edit</button></div>
        <p class="lbl">Job type</p>
        ${chipGroup("jobType", JOB_TYPES[s.toolId], q.jobType)}
        <label class="field full q-field"><span class="lbl">Job ZIP code</span><span class="input-wrap"><input data-q="zip" name="zip" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="e.g. 71111" value="${escapeHtml(q.zip)}" />${ICONS.pin}</span><small class="err">Enter a 5-digit ZIP</small></label>
        <p class="lbl">When do you need it?</p>
        ${chipGroup("timing", TIMINGS, q.timing)}
        <label class="field full q-field"><span class="lbl">Anything pros should know? <em class="opt">(optional)</em></span><textarea data-q="notes" rows="3" maxlength="600" placeholder="Access, timing, what’s there now…">${escapeHtml(q.notes)}</textarea></label>
        <p class="fine">Don’t include payment details or other sensitive information.</p>
      </div>
      <div class="sheet-foot"><button type="button" class="btn primary block" data-q-next data-testid="quote-continue" ${quoteValid1(q) ? "" : "disabled"}>Continue</button></div>
    </div>`;
  }
  const err = quoteContactValid(q);
  const canSend = !err && q.agree && q.share;
  return `<div class="quote-screen" data-testid="quote-step2">
    ${top}
    ${stepper(2)}
    <div class="scroll">
      <label class="field full q-field"><span class="lbl">Full name</span><span class="input-wrap"><input data-q="name" type="text" autocomplete="name" autocapitalize="words" value="${escapeHtml(q.name)}" /></span></label>
      <label class="field full q-field"><span class="lbl">Mobile <em class="req">Required</em></span><span class="input-wrap"><input data-q="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(555) 555-0142" value="${escapeHtml(q.phone)}" /></span></label>
      <label class="field full q-field"><span class="lbl">Email <em class="req">Required</em></span><span class="input-wrap"><input data-q="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="${escapeHtml(q.email)}" /></span></label>
      <p class="lbl">Best way to reach you</p>
      ${chipGroup("contactBy", ["Call", "Text", "Email"], q.contactBy, true)}
      <div class="consent">
        <label class="check"><input type="checkbox" data-q-check="agree" data-testid="consent-agree" ${q.agree ? "checked" : ""} /><span class="box">${ICONS.check}</span><span>${escapeHtml(CONSENT_AGREE).replace("Terms", '<a href="#" data-legal="terms">Terms</a>').replace("Privacy Policy", '<a href="#" data-legal="privacy">Privacy Policy</a>')} <em class="req">Required</em></span></label>
        <label class="check"><input type="checkbox" data-q-check="share" data-testid="consent-share" ${q.share ? "checked" : ""} /><span class="box">${ICONS.check}</span><span>${escapeHtml(CONSENT_SHARE).replace("up to 3 independent local contractors", "<b>up to 3 independent local contractors</b>")} <em class="req">Required to send to pros</em></span></label>
      </div>
      <p class="notice">${ICONS.shield}<span>${escapeHtml(REFERRAL_NOTICE)}</span></p>
      <p class="fine" data-q-err>${q.name || q.phone || q.email ? escapeHtml(err) : ""}</p>
    </div>
    <div class="sheet-foot"><button type="button" class="btn primary block" data-q-send data-testid="quote-send" ${canSend ? "" : "disabled"}>Send to up to 3 local pros</button></div>
  </div>`;
}

function refreshQuoteButtons(): void {
  const q = quote;
  if (!q) return;
  const next = root.querySelector<HTMLButtonElement>("[data-q-next]");
  if (next) next.disabled = !quoteValid1(q);
  const send = root.querySelector<HTMLButtonElement>("[data-q-send]");
  if (send) {
    const err = quoteContactValid(q);
    send.disabled = Boolean(err) || !q.agree || !q.share;
    const errEl = root.querySelector("[data-q-err]");
    if (errEl) errEl.textContent = err && (q.name || q.phone || q.email) ? err : !err && (!q.agree || !q.share) ? "Check both boxes to send your request to local pros." : "";
  }
}

let sending = false;

function bindQuote(): void {
  const q = quote;
  root.querySelectorAll<HTMLElement>("[data-q-chips]").forEach((group) => {
    const key = group.dataset.qChips as "jobType" | "timing" | "contactBy";
    const multi = group.dataset.multi === "1";
    group.querySelectorAll<HTMLElement>("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!q) return;
        const val = btn.dataset.val || "";
        if (multi) {
          const list = q.contactBy;
          q.contactBy = list.includes(val) ? list.filter((x) => x !== val) : [...list, val];
          btn.classList.toggle("on", q.contactBy.includes(val));
          btn.setAttribute("aria-checked", String(q.contactBy.includes(val)));
        } else {
          (q as Record<string, unknown>)[key] = val;
          group.querySelectorAll<HTMLElement>("button").forEach((b) => {
            b.classList.toggle("on", b === btn);
            b.setAttribute("aria-checked", String(b === btn));
          });
        }
        haptic("light");
        refreshQuoteButtons();
      });
    });
  });
  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-q]").forEach((el) => {
    el.addEventListener("input", () => {
      if (!q) return;
      const key = el.dataset.q as "zip" | "notes" | "name" | "phone" | "email";
      if (key === "zip") el.value = el.value.replace(/\D/g, "").slice(0, 5);
      if (key === "phone") el.value = formatUsPhone(el.value);
      q[key] = el.value;
      el.closest(".field")?.classList.remove("invalid");
      refreshQuoteButtons();
    });
    el.addEventListener("blur", () => {
      if (el.dataset.q === "zip" && el.value && !validZip(el.value)) el.closest(".field")?.classList.add("invalid");
    });
  });
  root.querySelectorAll<HTMLInputElement>("[data-q-check]").forEach((el) => {
    el.addEventListener("change", () => {
      if (!q) return;
      if (el.dataset.qCheck === "agree") q.agree = el.checked;
      else q.share = el.checked;
      haptic("light");
      refreshQuoteButtons();
    });
  });
  root.querySelector("[data-q-next]")?.addEventListener("click", () => {
    if (!q || !quoteValid1(q)) return;
    hideKeyboard();
    const s = current();
    if (s.kind === "quote") push({ kind: "quote", toolId: s.toolId, step: 2 });
  });
  root.querySelector("[data-q-send]")?.addEventListener("click", async () => {
    if (!q || sending) return;
    if (quoteContactValid(q) || !q.agree || !q.share) return;
    sending = true;
    hideKeyboard();
    const btn = root.querySelector<HTMLButtonElement>("[data-q-send]");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Sending…";
    }
    const isTest = /\btest\b/i.test(q.name) || /\btest\b/i.test(q.notes);
    try {
      const lead = await createLead({
        toolId: q.toolId,
        trade: TRADE[q.toolId],
        estimate: q.estimate,
        jobType: q.jobType,
        zip: q.zip.trim(),
        timing: q.timing,
        notes: q.notes.trim(),
        name: q.name.trim(),
        phone: q.phone.trim(),
        email: q.email.trim(),
        contactBy: q.contactBy,
        consentAgree: q.agree,
        consentShare: q.share,
        consentAt: new Date().toISOString(),
        termsVersion: TERMS_VERSION,
        consentVersion: CONSENT_VERSION,
        appVersion: APP_VERSION,
        platform: platform(),
        test: isTest,
      });
      haptic(lead.status === "sent" ? "success" : "medium");
      // The form steps are done: Back from the confirmation goes to the calculator.
      const toolIdx = stacks[tab].findIndex((x) => x.kind === "quote");
      stacks[tab] = stacks[tab].slice(0, toolIdx);
      stacks[tab].push({ kind: "quote", toolId: q.toolId, step: 3, leadId: lead.id });
      quote = null;
      render();
    } finally {
      sending = false;
    }
  });
  root.querySelector("[data-quote-close]")?.addEventListener("click", () => closeQuote());
  root.querySelector("[data-quote-requests]")?.addEventListener("click", () => {
    closeQuote(false);
    tab = "settings";
    stacks.settings = [{ kind: "tab", tab: "settings" }, { kind: "leads" }];
    render();
  });
}

function closeQuote(doRender = true): void {
  const s = stacks[tab];
  const idx = s.findIndex((x) => x.kind === "quote");
  if (idx > 0) stacks[tab] = s.slice(0, idx);
  if (doRender) render();
}

// ---------- action sheet ----------

function actionSheet(title: string, actions: { label: string; danger?: boolean; testid?: string; run: () => void }[]): void {
  document.querySelector(".sheet-backdrop")?.remove();
  const wrap = document.createElement("div");
  wrap.className = "sheet-backdrop";
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-label="${escapeHtml(title)}">
    <p class="sheet-title">${escapeHtml(title)}</p>
    <div class="sheet-actions">${actions
      .map((a, i) => `<button type="button" class="sheet-btn ${a.danger ? "danger" : ""}" data-i="${i}" ${a.testid ? `data-testid="${a.testid}"` : ""}>${escapeHtml(a.label)}</button>`)
      .join("")}</div>
    <button type="button" class="sheet-btn cancel" data-cancel>Cancel</button>
  </div>`;
  const close = () => {
    wrap.classList.remove("show");
    window.setTimeout(() => wrap.remove(), 180);
  };
  wrap.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t === wrap || t.closest("[data-cancel]")) return close();
    const b = t.closest<HTMLElement>("[data-i]");
    if (b) {
      close();
      actions[Number(b.dataset.i)].run();
    }
  });
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("show"));
}

// ---------- PDF ----------

function resultPdfLines(): PdfLine[] | null {
  if (!lastSave || !lastView) return null;
  const v = lastView;
  const plain = (h: string) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  const lines: PdfLine[] = [
    { text: "JobsiteYard", size: 11, bold: true, color: [1, 0.42, 0.1], gap: 0 },
    { text: lastSave.title, size: 26, bold: true, gap: 40 },
    { text: new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }), size: 10, color: [0.42, 0.44, 0.5] },
    { text: "Inputs: " + v.chips.join(" · "), size: 12, gap: 30 },
    { text: v.cap.toUpperCase(), size: 10, bold: true, color: [0.42, 0.44, 0.5], gap: 34 },
    { text: `${v.big} ${v.unit}`, size: 30, bold: true, gap: 36 },
  ];
  if (v.sub) lines.push({ text: plain(v.sub), size: 12 });
  for (const [k, val] of [...v.stats, ...(v.rows || [])]) lines.push({ text: `${k[0].toUpperCase() + k.slice(1)}: ${val}`, size: 13, gap: 22 });
  if (v.warn) lines.push({ text: v.warn, size: 10, color: [0.8, 0.3, 0.1], gap: 26 });
  lines.push({ text: "Estimates for planning only. Confirm quantities with your supplier and follow local codes.", size: 9, color: [0.42, 0.44, 0.5], gap: 40 });
  lines.push({ text: "Made with JobsiteYard · jobsiteyard.com", size: 9, color: [0.42, 0.44, 0.5] });
  return lines;
}

async function exportResultPdf(): Promise<void> {
  const lines = resultPdfLines();
  if (!lines || !lastSave) {
    toast("Fix the inputs first");
    return;
  }
  const ok = await sharePdf(`JobsiteYard-${lastSave.toolId}.pdf`, makePdf(lines), `${lastSave.title} — JobsiteYard`);
  if (!ok) toast("Couldn’t create the PDF");
}

async function exportSavedPdf(): Promise<void> {
  const all = loadSaved();
  const items = savedFolder ? all.filter((j) => j.folder === savedFolder) : all;
  if (!items.length) return;
  const lines: PdfLine[] = [
    { text: "JobsiteYard", size: 11, bold: true, color: [1, 0.42, 0.1], gap: 0 },
    { text: savedFolder ? `Project: ${savedFolder}` : "Saved jobs", size: 24, bold: true, gap: 38 },
    { text: new Date().toLocaleDateString("en-US", { dateStyle: "medium" }) + `  ·  ${items.length} item${items.length === 1 ? "" : "s"}`, size: 10, color: [0.42, 0.44, 0.5] },
  ];
  for (const j of items) {
    lines.push({ text: j.title, size: 14, bold: true, gap: 30 });
    lines.push({ text: j.summary, size: 12, gap: 18 });
    if (j.detail) lines.push({ text: j.detail, size: 11, color: [0.42, 0.44, 0.5], gap: 16 });
  }
  lines.push({ text: "Estimates for planning only. Confirm quantities with your supplier.", size: 9, color: [0.42, 0.44, 0.5], gap: 36 });
  const name = (savedFolder || "saved-jobs").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const ok = await sharePdf(`JobsiteYard-${name}.pdf`, makePdf(lines), savedFolder || "Saved jobs");
  if (!ok) toast("Couldn’t create the PDF");
}

// ---------- fraction keys (imperial length fields) ----------

let fracBar: HTMLElement | null = null;

function ensureFracBar(): HTMLElement {
  if (fracBar) return fracBar;
  const bar = document.createElement("div");
  bar.className = "frac-bar";
  bar.setAttribute("data-testid", "frac-bar");
  bar.hidden = true;
  bar.innerHTML = [`<button type="button" data-ins="′ " data-only="ft" aria-label="feet">ft ′</button>`, `<button type="button" data-ins="″" aria-label="inches">in ″</button>`]
    .concat(FRACTION_KEYS.map((f) => `<button type="button" data-ins="${f}" aria-label="${f} inch">${f}</button>`))
    .join("");
  bar.addEventListener("pointerdown", (e) => e.preventDefault());
  bar.addEventListener("mousedown", (e) => e.preventDefault());
  bar.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-ins]");
    const input = document.activeElement;
    if (!b || !(input instanceof HTMLInputElement)) return;
    const text = b.dataset.ins || "";
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.setRangeText(text, start, end, "end");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    haptic("light");
  });
  document.body.appendChild(bar);
  fracBar = bar;
  return bar;
}

function updateFracBar(): void {
  const el = document.activeElement as HTMLInputElement | null;
  const len = el && el.tagName === "INPUT" ? el.dataset.len : undefined;
  const bar = ensureFracBar();
  const show = Boolean(len) && units() === "imperial";
  bar.hidden = !show;
  document.documentElement.classList.toggle("frac-open", show);
  if (show) bar.querySelectorAll<HTMLElement>("[data-only]").forEach((b) => (b.hidden = b.dataset.only !== len));
}

// ---------- render / navigation ----------

function render(): void {
  flushHistory();
  settings = loadSettings();
  const ae = document.activeElement as HTMLElement | null;
  if (ae && ae !== document.body && typeof ae.blur === "function") ae.blur();
  if (isKeyboardOpen()) hideKeyboard();
  document.querySelector(".sheet-backdrop")?.remove();
  const screen = current();
  if (screen.kind !== "tool") {
    visitEntryId = null;
    visitToolId = null;
  }
  let body = "";
  if (screen.kind === "tab" && screen.tab === "tools") body = renderTools();
  else if (screen.kind === "tab" && screen.tab === "saved") body = renderSaved();
  else if (screen.kind === "tab" && screen.tab === "recent") body = renderRecent();
  else if (screen.kind === "tab" && screen.tab === "settings") body = renderSettings();
  else if (screen.kind === "tool") body = renderTool(screen.id, screen.restore);
  else if (screen.kind === "legal") body = renderLegal(screen.page);
  else if (screen.kind === "quote") body = renderQuote(screen);
  else if (screen.kind === "leads") body = renderLeads();

  const modal = screen.kind === "quote" || (screen.kind === "legal" && stacks[tab].some((x) => x.kind === "quote"));
  const cls = [
    "shell",
    screen.kind !== "tab" ? "pushed" : "",
    modal ? "modal" : "",
    screen.kind === "tab" ? "tab-" + screen.tab : "screen-" + screen.kind,
  ].join(" ");
  root.innerHTML = `<div class="${cls}">${body}<div class="ad-strip" aria-hidden="true"></div>${modal ? "" : tabBar()}</div>`;
  applyTheme();
  writeHash();
  bind();
  updateFracBar();
  if (screen.kind === "tool") {
    bindTool(screen.id, screen.restore);
    showCalculatorBanner().catch(() => undefined);
  } else {
    hideBanner().catch(() => undefined);
  }
  if (screen.kind === "tab" && screen.tab === "tools") filterHome();
  if (screen.kind === "quote") bindQuote();
}

function push(screen: Screen): void {
  stacks[tab].push(screen);
  haptic("light");
  render();
}

function pop(): boolean {
  if (document.querySelector(".sheet-backdrop")) {
    document.querySelector(".sheet-backdrop")?.remove();
    return true;
  }
  if (stacks[tab].length > 1) {
    stacks[tab].pop();
    render();
    return true;
  }
  if (tab !== "tools") {
    tab = "tools";
    render();
    return true;
  }
  return false;
}

function toggleFavorite(id: ToolId): boolean {
  const favs = settings.favorites;
  const on = !favs.includes(id);
  settings.favorites = on ? [...favs, id] : favs.filter((f) => f !== id);
  saveSettings(settings);
  haptic("light");
  return on;
}

function openTool(id: ToolId): void {
  tab = "tools";
  stacks.tools = [{ kind: "tab", tab: "tools" }, { kind: "tool", id }];
  haptic("light");
  render();
}

function savedActions(id: string): void {
  const job = loadSaved().find((j) => j.id === id);
  if (!job) return;
  actionSheet(job.title, [
    {
      label: "Rename",
      run: () => {
        const title = window.prompt("Rename job", job.title);
        if (title != null) {
          renameSaved(id, title);
          render();
        }
      },
    },
    { label: job.folder ? "Move to another project" : "Add to a project", run: () => moveSheet(id) },
    { label: "Share", run: () => shareText(job.title, `${job.title}\n${job.summary}\n${job.detail}`) },
    {
      label: "Delete",
      danger: true,
      testid: "delete-saved",
      run: () => {
        deleteSaved(id);
        haptic("medium");
        render();
        toast("Deleted");
      },
    },
  ]);
}

function moveSheet(id: string): void {
  const job = loadSaved().find((j) => j.id === id);
  const folders = loadFolders();
  actionSheet("Move to project", [
    ...folders.map((f) => ({ label: (job?.folder === f ? "✓ " : "") + f, run: () => (moveSaved(id, f), render(), toast(`Moved to ${f}`)) })),
    {
      label: "New project…",
      run: () => {
        const name = window.prompt("Project name", "")?.trim();
        if (!name) return;
        addFolder(name);
        moveSaved(id, name);
        render();
        toast(`Moved to ${name}`);
      },
    },
    ...(job?.folder ? [{ label: "Remove from project", run: () => (moveSaved(id, undefined), render()) }] : []),
  ]);
}

let mailLinksBound = false;
function bindMailLinks(): void {
  if (mailLinksBound) return;
  mailLinksBound = true;
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement | null)?.closest?.("a");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (href.startsWith("mailto:") || href.startsWith("tel:")) {
      e.preventDefault();
      void openExternal(href);
    }
  });
}

function bind(): void {
  bindMailLinks();
  root.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = (btn as HTMLElement).dataset.tab as Tab;
      // Re-tapping the active tab pops its stack back to the root screen.
      if (next === tab && stacks[tab].length > 1) stacks[tab] = [{ kind: "tab", tab }];
      else if (next === tab) root.querySelector(".scroll")?.scrollTo({ top: 0, behavior: "smooth" });
      tab = next;
      haptic("light");
      render();
    });
  });
  root.querySelectorAll<HTMLElement>("[data-open-tool]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("[data-fav-toggle]")) return;
      openTool(el.dataset.openTool as ToolId);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openTool(el.dataset.openTool as ToolId);
      }
    });
  });
  root.querySelectorAll<HTMLElement>("[data-fav-toggle]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.favToggle as ToolId;
      const on = toggleFavorite(id);
      const s = current();
      if (s.kind === "tool") {
        btn.classList.toggle("on", on);
        btn.innerHTML = on ? ICONS.starF : ICONS.star;
        btn.setAttribute("aria-label", on ? "Remove from favorites" : "Add to favorites");
        toast(on ? "Added to favorites" : "Removed from favorites");
      } else render();
    });
  });
  root.querySelector("[data-fav-edit]")?.addEventListener("click", () => {
    favEdit = !favEdit;
    render();
  });
  root.querySelectorAll<HTMLElement>("[data-fav-pick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleFavorite(btn.dataset.favPick as ToolId);
      render();
    });
  });
  const search = root.querySelector<HTMLInputElement>("[data-search]");
  search?.addEventListener("input", () => {
    homeQuery = search.value;
    filterHome();
  });
  search?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") search.blur();
  });
  root.querySelectorAll<HTMLElement>("[data-cat]").forEach((btn) => {
    if (!btn.classList.contains("chip")) return;
    btn.addEventListener("click", () => {
      homeCat = btn.dataset.cat as typeof homeCat;
      root.querySelectorAll<HTMLElement>("[data-cats] .chip").forEach((b) => {
        b.classList.toggle("on", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      haptic("light");
      filterHome();
    });
  });
  root.querySelector("[data-close-quote]")?.addEventListener("click", () => closeQuote());
  root.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => pop()));
  root.querySelectorAll("[data-save]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!lastSave) {
        toast("Fix the inputs before saving");
        return;
      }
      const now = Date.now();
      upsertSaved({ ...lastSave, id: newId(), createdAt: now, updatedAt: now });
      haptic("success");
      toast("Saved — find it in the Saved tab");
    });
  });
  root.querySelectorAll("[data-share-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      haptic("light");
      shareText(lastShare.title, lastShare.text || "JobsiteYard calculation");
    });
  });
  root.querySelector("[data-pdf]")?.addEventListener("click", () => exportResultPdf());
  root.querySelector("[data-quote]")?.addEventListener("click", () => {
    const s = current();
    if (s.kind === "tool") startQuote(s.id);
  });
  root.querySelector("[data-info]")?.addEventListener("click", () => {
    const how = root.querySelector<HTMLElement>("[data-how]");
    if (!how) return;
    how.classList.add("flash");
    how.scrollIntoView({ block: "center", behavior: "smooth" });
    window.setTimeout(() => how.classList.remove("flash"), 1400);
  });
  root.querySelectorAll<HTMLElement>("[data-saved-more]").forEach((btn) => {
    btn.addEventListener("click", () => savedActions(btn.dataset.savedMore!));
  });
  root.querySelectorAll<HTMLElement>("[data-folder]").forEach((btn) => {
    btn.addEventListener("click", () => {
      savedFolder = btn.dataset.folder || "";
      render();
    });
  });
  root.querySelector("[data-new-folder]")?.addEventListener("click", () => {
    const name = window.prompt("New project name (e.g. Smith driveway)", "")?.trim();
    if (!name) return;
    addFolder(name);
    savedFolder = name;
    render();
  });
  root.querySelector<HTMLElement>("[data-delete-folder]")?.addEventListener("click", (e) => {
    const name = (e.currentTarget as HTMLElement).dataset.deleteFolder || "";
    deleteFolder(name);
    savedFolder = "";
    render();
  });
  root.querySelector("[data-export]")?.addEventListener("click", () => exportSavedPdf());
  root.querySelectorAll("[data-open-saved]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const job = loadSaved().find((j) => j.id === (btn as HTMLElement).dataset.openSaved);
      if (!job) return;
      tab = "tools";
      stacks.tools = [{ kind: "tab", tab: "tools" }, { kind: "tool", id: job.toolId, restore: job }];
      render();
    });
  });
  root.querySelector("[data-clear-history]")?.addEventListener("click", () => {
    clearHistory();
    render();
  });
  root.querySelectorAll("[data-legal]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const page = (btn as HTMLElement).dataset.legal as "privacy" | "terms";
      if (current().kind === "quote") push({ kind: "legal", page });
      else {
        tab = "settings";
        push({ kind: "legal", page });
      }
    });
  });
  root.querySelector("[data-open-leads]")?.addEventListener("click", () => push({ kind: "leads" }));
  root.querySelectorAll<HTMLElement>("[data-lead-retry]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      btn.textContent = "Sending…";
      const l = await sendLead(btn.dataset.leadRetry!);
      toast(l?.status === "sent" ? "Sent" : "Still can’t send — we’ll keep trying");
      render();
    });
  });
  root.querySelectorAll<HTMLElement>("[data-lead-delete-req]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ref = btn.dataset.leadDeleteReq || "";
      openExternal(`mailto:support@jobsiteyard.com?subject=${encodeURIComponent("Delete my JobsiteYard request " + ref)}&body=${encodeURIComponent("Please delete my quote request " + ref + " and withdraw my consent to be contacted.")}`);
    });
  });
  root.querySelectorAll<HTMLElement>("[data-lead-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!window.confirm("Remove this request from this phone? It doesn’t delete what we already received.")) return;
      deleteLeadLocal(btn.dataset.leadRemove!);
      render();
    });
  });
  root.querySelector("[data-support]")?.addEventListener("click", () => openExternal("mailto:support@jobsiteyard.com"));
  root.querySelector("[data-rate]")?.addEventListener("click", () => rateApp());
  root.querySelector("[data-privacy-choices]")?.addEventListener("click", async () => {
    const ok = await showPrivacyChoices();
    if (!ok) toast("Ad privacy choices are available in the installed app");
  });
  root.querySelectorAll<HTMLElement>("[data-seg-setting]").forEach((group) => {
    group.querySelectorAll<HTMLElement>("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = group.dataset.segSetting;
        const val = btn.dataset.val!;
        if (key === "units") settings.units = val === "metric" ? "metric" : "imperial";
        if (key === "appearance") settings.appearance = val === "dark" ? "dark" : val === "light" ? "light" : "auto";
        saveSettings(settings);
        haptic("light");
        render();
      });
    });
  });
  root.querySelectorAll("[data-setting]").forEach((el) => {
    el.addEventListener("change", () => {
      const key = (el as HTMLElement).dataset.setting as keyof Settings;
      if (key === "haptics") settings.haptics = (el as HTMLInputElement).checked;
      else if (key === "wastePct") settings.wastePct = Math.max(0, Number((el as HTMLInputElement).value) || 0);
      else if (key === "readyMixPrice") settings.readyMixPrice = Math.max(0, Number((el as HTMLInputElement).value) || 0);
      saveSettings(settings);
      haptic("light");
      toast("Settings saved");
    });
  });
  let versionTaps = 0;
  let versionTapTimer = 0;
  root.querySelector("[data-version-tap]")?.addEventListener("click", () => {
    versionTaps++;
    window.clearTimeout(versionTapTimer);
    versionTapTimer = window.setTimeout(() => (versionTaps = 0), 1500);
    if (versionTaps >= 5) {
      versionTaps = 0;
      const pre = root.querySelector("[data-testid=ad-diag]") as HTMLElement | null;
      if (pre) {
        const leads = loadLeads();
        const base = "Ad diagnostics\n" + adDiagnostics() + `\n--\nquote requests: ${leads.length} (${leads.filter((l) => l.status !== "sent").length} unsent)${leads[0]?.lastError ? "\nlast lead error: " + leads[0].lastError : ""}`;
        pre.textContent = base;
        void otaDiagnostics().then((line) => {
          pre.textContent = `${base}\n--\n${line}`;
        });
        pre.hidden = false;
        pre.scrollIntoView({ block: "nearest" });
      }
    }
  });
  root.querySelectorAll("[data-ext]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openExternal((btn as HTMLElement).dataset.ext!);
    });
  });
  privacyChoicesRequired().then((req) => {
    const btn = root.querySelector("[data-privacy-choices]") as HTMLElement | null;
    if (btn && !req && document.documentElement.classList.contains("is-native")) {
      btn.setAttribute("data-optional-privacy", "1");
    }
  });
}

function bindSwipeBack(): void {
  let x0 = 0;
  let y0 = 0;
  let tracking = false;
  document.addEventListener(
    "touchstart",
    (e) => {
      const t = e.changedTouches[0];
      tracking = t.clientX <= 24 && stacks[tab].length > 1;
      x0 = t.clientX;
      y0 = t.clientY;
    },
    { passive: true },
  );
  document.addEventListener(
    "touchend",
    (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      if (t.clientX - x0 > 80 && Math.abs(t.clientY - y0) < 60) pop();
    },
    { passive: true },
  );
}

export function startApp(el: HTMLElement): void {
  root = el;
  parseHash();
  window.addEventListener("hashchange", () => {
    parseHash();
    render();
  });
  onHardwareBack(() => {
    const el = document.activeElement as HTMLElement | null;
    if (document.documentElement.classList.contains("kb-open") && el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
      el.blur();
      return true;
    }
    return pop();
  });
  initKeyboardWatch();
  onKeyboardChange((open) => {
    setKeyboardOpen(open).catch(() => undefined);
    updateFracBar();
  });
  document.addEventListener("focusin", () => updateFracBar());
  document.addEventListener("focusout", () => window.setTimeout(updateFracBar, 0));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushHistory();
  });
  darkQuery?.addEventListener?.("change", () => applyTheme());
  bindSwipeBack();
  render();
}

/** Re-render the current screen (used after background lead retries). */
export function refreshIfShowing(kind: "leads" | "quote" | "settings"): void {
  const s = current();
  if ((s.kind === "leads" && kind === "leads") || (s.kind === "quote" && kind === "quote" && s.step === 3) || (s.kind === "tab" && s.tab === "settings" && kind === "settings")) render();
}
