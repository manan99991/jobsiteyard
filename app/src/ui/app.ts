import { TOOLS, TOOL_BY_ID, type ToolId } from "../data/tools";
import { DEFAULT_SOLAR_LOADS } from "../data/solar-models";
import { asphalt, boardfoot, concrete, dirt, gravel, mulch, roof, stairs, type ConcreteShape, type DirtMode } from "../math/calculators";
import { fmt, ftin, money, pitchLabel } from "../math/format";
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
  volumeUnit,
  weightUnit,
  yd3ToDisplay,
  type UnitSystem,
} from "../math/units";
import { adDiagnostics, hideBanner, privacyChoicesRequired, setKeyboardOpen, showCalculatorBanner, showPrivacyChoices } from "../native/ads";
import { initKeyboardWatch, onKeyboardChange } from "../native/keyboard";
import { APP_VERSION, haptic, onHardwareBack, openExternal, rateApp, shareText } from "../native/bridge";
import { PRIVACY_HTML, TERMS_HTML } from "../legal";
import {
  clearHistory,
  deleteSaved,
  loadHistory,
  loadSaved,
  loadSettings,
  newId,
  upsertHistory,
  renameSaved,
  saveSettings,
  upsertSaved,
  type SavedJob,
  type Settings,
} from "../store";
import { ICONS } from "./icons";

type Tab = "tools" | "saved" | "recent" | "settings";
type Screen =
  | { kind: "tab"; tab: Tab }
  | { kind: "tool"; id: ToolId; restore?: SavedJob }
  | { kind: "legal"; page: "privacy" | "terms" };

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

let tab: Tab = "tools";
let settings: Settings = loadSettings();
let root: HTMLElement;
let toastTimer = 0;
let historyStamp = "";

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
  }
  if (tab === "settings" && (parts[1] === "privacy" || parts[1] === "terms")) {
    stacks.settings.push({ kind: "legal", page: parts[1] });
  }
}

function writeHash(): void {
  const screen = current();
  let next = `#/${tab}`;
  if (screen.kind === "tool") next = `#/tools/${screen.id}`;
  if (screen.kind === "legal") next = `#/settings/${screen.page}`;
  if (location.hash !== next) history.replaceState(null, "", next);
}

function toast(msg: string): void {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el?.classList.remove("show"), 1800);
}

function num(form: HTMLFormElement, name: string): number | null {
  const el = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
  if (!el) return null;
  const raw = String(el.value ?? "").trim();
  if (raw === "") return null;
  const v = Number(raw);
  if (!Number.isFinite(v) || v < 0) return null;
  return v;
}

function requirePositive(form: HTMLFormElement, names: string[]): Record<string, number> | null {
  const out: Record<string, number> = {};
  let ok = true;
  for (const name of names) {
    const field = form.querySelector(`[data-field="${name}"]`);
    const v = num(form, name);
    if (v === null || v <= 0) {
      field?.classList.add("invalid");
      ok = false;
    } else {
      field?.classList.remove("invalid");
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
  opts: { step?: string; optional?: boolean } = {},
): string {
  return `<label class="field" data-field="${name}">
    <span>${label}</span>
    <span class="input-wrap">
      <input name="${name}" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${value}" data-optional="${opts.optional ? "1" : "0"}" />
      ${unit ? `<em>${unit}</em>` : ""}
    </span>
    <small class="err">Enter a number greater than 0</small>
  </label>`;
}

function selectField(name: string, label: string, options: { value: string; label: string }[], selected: string): string {
  return `<label class="field" data-field="${name}">
    <span>${label}</span>
    <span class="input-wrap">
      <select name="${name}">${options.map((o) => `<option value="${o.value}" ${o.value === selected ? "selected" : ""}>${o.label}</option>`).join("")}</select>
    </span>
  </label>`;
}

function units(): UnitSystem {
  return settings.units;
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

function header(title: string, back: boolean, actions = ""): string {
  return `<header class="nav-bar">
    ${back ? `<button type="button" class="icon-btn" data-back aria-label="Back">${ICONS.back}</button>` : `<span class="icon-btn ghost"></span>`}
    <h1>${title}</h1>
    <div class="nav-actions">${actions}</div>
  </header>`;
}

function tabBar(): string {
  return `<nav class="tabbar" id="tabbar" aria-label="Main">
    ${TABS.map(
      (t) => `<button type="button" class="tab ${t.id === tab ? "on" : ""}" data-tab="${t.id}" data-testid="tab-${t.id}">
        ${ICONS[t.id]}<span>${t.label}</span>
      </button>`,
    ).join("")}
  </nav>`;
}

function renderTools(): string {
  const cats = ["Materials", "Structure", "Planning"] as const;
  return `${header("JobsiteYard", false)}
    <div class="scroll" data-testid="tools-screen">
      <p class="lede">Jobsite calculators that work offline. Pick a tool to start.</p>
      ${cats
        .map((cat) => {
          const items = TOOLS.filter((t) => t.category === cat);
          return `<section class="group"><h2>${cat}</h2><div class="tool-grid">${items
            .map(
              (t) => `<button type="button" class="tool-card" data-open-tool="${t.id}" data-testid="tool-${t.id}">
                <span class="tool-ico">${ICONS[t.id]}</span>
                <strong>${t.name}</strong>
                <small>${t.short}</small>
              </button>`,
            )
            .join("")}</div></section>`;
        })
        .join("")}
    </div>`;
}

function renderSaved(): string {
  const items = loadSaved();
  return `${header("Saved", false)}
    <div class="scroll" data-testid="saved-screen">
      ${
        items.length === 0
          ? `<div class="empty"><strong>No saved jobs yet</strong><p>Run a calculator, then tap Save. Jobs stay on this device.</p></div>`
          : `<ul class="list">${items
              .map(
                (j) => `<li class="list-row" data-saved-id="${j.id}" data-testid="saved-item">
                  <button type="button" class="list-main" data-open-saved="${j.id}">
                    <strong>${escapeHtml(j.title)}</strong>
                    <small>${escapeHtml(j.summary)}</small>
                  </button>
                  <button type="button" class="icon-btn" data-rename="${j.id}" aria-label="Rename">${ICONS.edit}</button>
                  <button type="button" class="icon-btn" data-share-saved="${j.id}" aria-label="Share">${ICONS.share}</button>
                  <button type="button" class="icon-btn danger" data-delete="${j.id}" data-testid="delete-saved" aria-label="Delete">${ICONS.trash}</button>
                </li>`,
              )
              .join("")}</ul>`
      }
    </div>`;
}

function renderRecent(): string {
  const items = loadHistory();
  return `${header("Recent", false, items.length ? `<button type="button" class="text-btn" data-clear-history>Clear</button>` : "")}
    <div class="scroll" data-testid="recent-screen">
      ${
        items.length === 0
          ? `<div class="empty"><strong>No recent calculations</strong><p>Results you compute show up here automatically.</p></div>`
          : `<ul class="list">${items
              .map(
                (h) => `<li class="list-row">
                  <button type="button" class="list-main" data-open-tool="${h.toolId}">
                    <strong>${escapeHtml(h.title)}</strong>
                    <small>${escapeHtml(h.summary)} · ${new Date(h.at).toLocaleString()}</small>
                  </button>
                </li>`,
              )
              .join("")}</ul>`
      }
    </div>`;
}

function renderSettings(): string {
  return `${header("Settings", false)}
    <div class="scroll" data-testid="settings-screen">
      <section class="group"><h2>Calculations</h2>
        <div class="settings-card">
          <label class="setting"><span>Units</span>
            <select data-setting="units" data-testid="setting-units">
              <option value="imperial" ${settings.units === "imperial" ? "selected" : ""}>Imperial (ft, in)</option>
              <option value="metric" ${settings.units === "metric" ? "selected" : ""}>Metric (m, cm)</option>
            </select>
          </label>
          <label class="setting"><span>Default waste %</span>
            <input data-setting="wastePct" data-testid="setting-waste" type="text" inputmode="decimal" value="${settings.wastePct}" />
          </label>
          <label class="setting"><span>Ready-mix price / cu yd</span>
            <input data-setting="readyMixPrice" data-testid="setting-price" type="text" inputmode="decimal" value="${settings.readyMixPrice}" />
          </label>
        </div>
      </section>
      <section class="group"><h2>App</h2>
        <div class="settings-card">
          <label class="setting switch"><span>Haptics</span>
            <input data-setting="haptics" data-testid="setting-haptics" type="checkbox" ${settings.haptics ? "checked" : ""} />
          </label>
          <button type="button" class="setting link" data-privacy-choices data-testid="ad-privacy">Ad privacy choices</button>
          <button type="button" class="setting link" data-legal="privacy">Privacy policy</button>
          <button type="button" class="setting link" data-legal="terms">Terms of service</button>
          <button type="button" class="setting link" data-support>Support · support@jobsiteyard.com</button>
          <button type="button" class="setting link" data-rate>Rate the app</button>
          <div class="setting"><span>Version</span><em data-testid="app-version" data-version-tap>${APP_VERSION}</em></div>
          <pre class="diag" data-testid="ad-diag" hidden></pre>
        </div>
      </section>
    </div>`;
}

function renderLegal(page: "privacy" | "terms"): string {
  const title = page === "privacy" ? "Privacy policy" : "Terms of service";
  const html = page === "privacy" ? PRIVACY_HTML : TERMS_HTML;
  return `${header(title, true)}<div class="scroll legal">${html}</div>`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function toolShell(id: ToolId, formHtml: string, how: string): string {
  const meta = TOOL_BY_ID[id];
  return `${header(meta.name, true, `<button type="button" class="icon-btn" data-share-tool aria-label="Share">${ICONS.share}</button>`)}
    <div class="scroll tool-scroll" data-testid="tool-screen" data-tool="${id}">
      <form id="calc" class="calc" novalidate>${formHtml}
        <div class="result" data-testid="result-card" aria-live="polite">
          <p class="result-kicker">Result</p>
          <p class="result-main" data-testid="result-main">—</p>
          <div class="result-grid" data-result-grid></div>
          <p class="result-warn" data-result-warn hidden></p>
          <p class="result-error" data-result-error hidden>Check the highlighted fields.</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn primary" data-save data-testid="save-btn">Save</button>
          <button type="button" class="btn" data-share-tool data-testid="share-btn">Share</button>
        </div>
        <details class="how"><summary>How it works</summary><p>${how}</p></details>
      </form>
    </div>`;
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
      `<div class="seg" data-seg="shape">
        ${(["slab", "footing", "column", "stairs"] as ConcreteShape[])
          .map((s) => `<button type="button" data-shape="${s}" class="${s === shape ? "on" : ""}">${s === "column" ? "Column" : s[0].toUpperCase() + s.slice(1)}</button>`)
          .join("")}
      </div>
      <input type="hidden" name="shape" value="${shape}" />
      <div data-shape-fields="slab footing">${field("length", "Length", L(20), lu)}${field("width", "Width", L(10), lu)}${field("depth", "Thickness / depth", S(4), su)}</div>
      <div data-shape-fields="column" hidden>${field("dia", "Diameter", S(12), su)}${field("height", "Height / depth", L(4), lu)}${field("qty", "Quantity", 6, "")}</div>
      <div data-shape-fields="stairs" hidden>${field("stairWidth", "Width", L(10), lu)}${field("steps", "Number of steps", 5, "")}${field("riser", "Riser height", S(7), su)}${field("tread", "Tread depth", S(11), su)}${field("platform", "Top platform depth", "0", su, { optional: true })}</div>
      ${field("waste", "Extra for waste", waste, "%", { optional: true })}
      ${field("price", "Ready-mix price per cu yd", price, "$", { optional: true })}`,
      TOOL_BY_ID.concrete.how,
    );
  }
  if (id === "gravel") {
    return toolShell(
      id,
      `${field("length", "Length", L(30), lu)}${field("width", "Width", L(12), lu)}${field("depth", "Depth", S(4), su)}
      ${selectField("densityPreset", "Material", [
        { value: "1.4", label: "Gravel / crushed stone (~1.4 t/yd³)" },
        { value: "1.35", label: "Pea gravel (~1.35 t/yd³)" },
        { value: "1.5", label: "Crushed limestone (~1.5 t/yd³)" },
        { value: "1.25", label: "River rock (~1.25 t/yd³)" },
        { value: "custom", label: "Custom density" },
      ], "1.4")}
      <div data-custom-dens hidden>${field("density", "Custom density", 1.4, "t/yd³")}</div>
      ${field("compact", "Compaction allowance", 10, "%", { optional: true })}
      ${field("price", "Price per ton", 45, "$", { optional: true })}`,
      TOOL_BY_ID.gravel.how,
    );
  }
  if (id === "asphalt") {
    return toolShell(
      id,
      `${field("length", "Length", L(40), lu)}${field("width", "Width", L(12), lu)}${field("depth", "Compacted thickness", S(3), su)}
      ${field("density", "Asphalt density", 145, "lb/ft³")}${field("waste", "Extra for waste", 5, "%", { optional: true })}
      ${field("low", "Installed cost, low", 3, "$/sq ft", { optional: true })}${field("high", "Installed cost, high", 7, "$/sq ft", { optional: true })}`,
      TOOL_BY_ID.asphalt.how,
    );
  }
  if (id === "dirt") {
    return toolShell(
      id,
      `<div class="seg" data-seg="mode">
        <button type="button" data-mode="excavation" class="on">Excavation</button>
        <button type="button" data-mode="fill">Fill</button>
      </div>
      <input type="hidden" name="mode" value="excavation" />
      ${field("length", "Length", L(30), lu)}${field("width", "Width", L(20), lu)}${field("depth", "Depth", S(24), su)}
      ${field("factor", "Swell", 25, "%", { optional: true })}
      <div data-fill-only hidden>${field("swell", "Swell of delivered fill", 20, "%", { optional: true })}</div>
      ${field("density", "Soil density (bank)", 1.3, "t/yd³")}${field("truck", "Truck capacity (loose)", 12, "cu yd")}`,
      TOOL_BY_ID.dirt.how,
    );
  }
  if (id === "mulch") {
    return toolShell(
      id,
      `${field("length", "Length", L(20), lu)}${field("width", "Width", L(8), lu)}${field("depth", "Depth", S(3), su)}${field("waste", "Extra allowance", 0, "%", { optional: true })}`,
      TOOL_BY_ID.mulch.how,
    );
  }
  if (id === "stairs") {
    return toolShell(
      id,
      `${field("rise", "Total rise (floor to floor)", S(105), su)}${field("riser", "Target riser height", S(7.5), su)}${field("tread", "Tread depth", S(10), su)}`,
      TOOL_BY_ID.stairs.how,
    );
  }
  if (id === "roof") {
    return toolShell(
      id,
      `${field("rise", "Rise", S(72), su)}${field("run", "Run", S(144), su)}${field("overhang", "Overhang (horizontal)", S(12), su, { optional: true })}${field("footprint", "Building footprint area", u === "metric" ? roundDisp(sqftToDisplay(1500, "metric")) : 1500, areaUnit(u), { optional: true })}`,
      TOOL_BY_ID.roof.how,
    );
  }
  if (id === "boardfoot") {
    return toolShell(
      id,
      `${field("thick", "Thickness", 2, "in")}${field("width", "Width", 6, "in")}${field("length", "Length", 96, "in")}${field("qty", "Quantity", 10, "")}${field("price", "Price per board foot", "4.50", "$", { optional: true })}
      <p class="hint">Board feet stay in inches — that is how lumber is sold.</p>`,
      TOOL_BY_ID.boardfoot.how,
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
    return toolShell(
      id,
      `<div class="load-head"><span></span><span>Device</span><span>W</span><span>Hours</span></div>${rows}
      <div class="models" data-models></div>`,
      TOOL_BY_ID.solar.how,
    );
  }
  return toolShell(
    id,
    `<div class="choice-block"><p>1 · Your trade</p><div class="chips" data-choice="trade">
      ${["hvac", "plumbing", "electrical", "cleaning", "landscaping", "gc", "other"].map((v) => `<button type="button" data-val="${v}">${v === "gc" ? "General contractor" : v[0].toUpperCase() + v.slice(1)}</button>`).join("")}
    </div></div>
    <div class="choice-block"><p>2 · Crew size</p><div class="chips" data-choice="crew">
      <button type="button" data-val="solo">Just me</button><button type="button" data-val="small">2–5</button><button type="button" data-val="mid">6–20</button><button type="button" data-val="large">20+</button>
    </div></div>
    <div class="choice-block"><p>3 · Top need</p><div class="chips" data-choice="need">
      <button type="button" data-val="schedule">Scheduling & dispatch</button><button type="button" data-val="invoice">Quoting & invoicing</button><button type="button" data-val="allinone">All-in-one</button><button type="button" data-val="mobile">Simple mobile jobs</button>
    </div></div>
    <input type="hidden" name="trade" /><input type="hidden" name="crew" /><input type="hidden" name="need" />
    <div class="models" data-models></div>`,
    TOOL_BY_ID.software.how,
  );
}

let lastShare = { title: "JobsiteYard", text: "" };
let lastSave: Omit<SavedJob, "id" | "createdAt" | "updatedAt"> | null = null;

function setResult(main: string, rows: [string, string][], warn = "", error = false): void {
  const mainEl = root.querySelector("[data-testid=result-main]");
  const grid = root.querySelector("[data-result-grid]");
  const warnEl = root.querySelector("[data-result-warn]") as HTMLElement | null;
  const errEl = root.querySelector("[data-result-error]") as HTMLElement | null;
  if (mainEl) mainEl.textContent = main;
  if (grid) grid.innerHTML = rows.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join("");
  if (warnEl) {
    warnEl.hidden = !warn;
    warnEl.textContent = warn;
  }
  if (errEl) errEl.hidden = !error;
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
}

function dropPendingHistory(): void {
  window.clearTimeout(historyTimer);
  pendingHistory = null;
}

function record(toolId: ToolId, title: string, summary: string, detail: string, payload: unknown): void {
  lastShare = { title: `${title} — JobsiteYard`, text: `${title}\n${summary}\n${detail}` };
  lastSave = { toolId, title, summary, detail, payload };
  if (suppressHistory) return;
  pendingHistory = { toolId, title, summary };
  window.clearTimeout(historyTimer);
  historyTimer = window.setTimeout(flushHistory, HISTORY_IDLE_MS);
}

function compute(form: HTMLFormElement, id: ToolId): void {
  const u = units();
  const fail = () => {
    setResult("—", [], "", true);
    lastSave = null;
    dropPendingHistory();
  };

  if (id === "concrete") {
    const shape = ((form.elements.namedItem("shape") as HTMLInputElement).value || "slab") as ConcreteShape;
    form.querySelectorAll<HTMLElement>("[data-shape-fields]").forEach((el) => {
      el.hidden = !(el.getAttribute("data-shape-fields") || "").split(" ").includes(shape);
    });
    const waste = num(form, "waste") ?? 0;
    const price = num(form, "price") ?? 0;
    let input;
    if (shape === "column") {
      const v = requirePositive(form, ["dia", "height", "qty"]);
      if (!v) return fail();
      input = { shape, length: 0, width: 0, depth: 0, dia: toInches(v.dia), height: toFeet(v.height), qty: v.qty, steps: 0, riser: 0, tread: 0, platform: 0, waste, price };
    } else if (shape === "stairs") {
      const v = requirePositive(form, ["stairWidth", "steps", "riser", "tread"]);
      if (!v) return fail();
      const platform = num(form, "platform") ?? 0;
      input = { shape, length: 0, width: toFeet(v.stairWidth), depth: 0, dia: 0, height: 0, qty: 1, steps: v.steps, riser: toInches(v.riser), tread: toInches(v.tread), platform: toInches(platform), waste, price };
    } else {
      const v = requirePositive(form, ["length", "width", "depth"]);
      if (!v) return fail();
      input = { shape, length: toFeet(v.length), width: toFeet(v.width), depth: toInches(v.depth), dia: 0, height: 0, qty: 1, steps: 0, riser: 0, tread: 0, platform: 0, waste, price };
    }
    const r = concrete(input);
    const cy = yd3ToDisplay(r.cy, u);
    setResult(`${fmt(cy, 2)} ${volumeUnit(u)}`, [
      ["Volume", `${fmt(u === "metric" ? r.cf * 0.028316846592 : r.cf, 1)} ${u === "metric" ? "m³" : "cu ft"}`],
      ["80 lb bags", fmt(r.bags80, 0)],
      ["60 lb bags", fmt(r.bags60, 0)],
      ["Est. ready-mix cost", money(r.cost)],
    ]);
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
    setResult(`${fmt(tonsToDisplay(r.tons, u), 2)} ${weightUnit(u)}`, [
      ["Order volume", `${fmt(yd3ToDisplay(r.order, u), 2)} ${volumeUnit(u)}`],
      ["Before compaction", `${fmt(yd3ToDisplay(r.cy, u), 2)} ${volumeUnit(u)}`],
      ["Est. material cost", money(r.cost)],
    ]);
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
    setResult(`${fmt(tonsToDisplay(r.tons, u), 2)} ${weightUnit(u)}`, [
      ["Paving area", `${fmt(sqftToDisplay(r.area, u), 0)} ${areaUnit(u)}`],
      ["Installed range", `${money(r.low)} – ${money(r.high)}`],
    ]);
    record(id, "Asphalt", `${fmt(r.tons, 2)} tons · ${fmt(r.area, 0)} sq ft`, `${money(r.low)} – ${money(r.high)}`, input);
    return;
  }

  if (id === "dirt") {
    const mode = ((form.elements.namedItem("mode") as HTMLInputElement).value || "excavation") as DirtMode;
    const fillOnly = form.querySelector("[data-fill-only]") as HTMLElement;
    fillOnly.hidden = mode !== "fill";
    const factorLabel = form.querySelector('[data-field="factor"] span');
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
    setResult(`${fmt(yd3ToDisplay(r.loose, u), 2)} ${volumeUnit(u)}`, [
      [mode === "fill" ? "Compacted fill volume" : "Bank (in-ground) volume", `${fmt(yd3ToDisplay(r.bank, u), 2)} ${volumeUnit(u)}`],
      [mode === "fill" ? "Bank yards to buy" : "Bank yards removed", `${fmt(yd3ToDisplay(r.needed, u), 2)} ${volumeUnit(u)}`],
      ["Weight", `${fmt(tonsToDisplay(r.tons, u), 1)} ${weightUnit(u)}`],
      ["Dump-truck loads", String(r.loads)],
    ]);
    record(id, "Dirt & fill", `${fmt(r.loose, 2)} cu yd loose · ${r.loads} loads`, `${fmt(r.tons, 1)} tons`, input);
    return;
  }

  if (id === "mulch") {
    const v = requirePositive(form, ["length", "width", "depth"]);
    if (!v) return fail();
    const input = { length: toFeet(v.length), width: toFeet(v.width), depth: toInches(v.depth), waste: num(form, "waste") ?? 0 };
    const r = mulch(input);
    setResult(`${fmt(yd3ToDisplay(r.cy, u), 2)} ${volumeUnit(u)}`, [
      ["Volume", `${fmt(u === "metric" ? r.cf * 0.028316846592 : r.cf, 1)} ${u === "metric" ? "m³" : "cu ft"}`],
      ["2 cu ft bags", fmt(r.bags2, 0)],
      ["3 cu ft bags", fmt(r.bags3, 0)],
    ]);
    record(id, "Mulch", `${fmt(r.cy, 2)} cu yd · ${fmt(r.bags2, 0)} × 2 cu ft bags`, "", input);
    return;
  }

  if (id === "stairs") {
    const v = requirePositive(form, ["rise", "riser", "tread"]);
    if (!v) return fail();
    const input = { rise: toInches(v.rise), riser: toInches(v.riser), tread: toInches(v.tread) };
    const r = stairs(input);
    const warn = r.warnings.length ? r.warnings.join(" ") + " IRC residential stairs: max 7¾ in. riser, min 10 in. tread." : "";
    setResult(
      `${r.risers} risers`,
      [
        ["Exact riser height", `${fmt(inchesToDisplay(r.riserH, u), 3)} ${smallUnit(u)}`],
        ["Treads", String(r.treads)],
        ["Total run", u === "metric" ? `${fmt(r.run / 0.3937007874 / 100, 2)} m` : ftin(r.run)],
        ["Stringer length", u === "metric" ? `${fmt(r.stringer / 0.3937007874 / 100, 2)} m` : ftin(r.stringer)],
        ["Stair angle", `${fmt(r.angle, 1)}°`],
      ],
      warn,
    );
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
    setResult(`${pitchLabel(r.pitch)} : 12`, [
      ["Angle", `${fmt(r.angle, 1)}°`],
      ["Slope class", r.slopeClass],
      ["Common rafter", u === "metric" ? `${fmt(r.common / 0.3937007874 / 100, 2)} m` : ftin(r.common)],
      ["Rafter incl. overhang", u === "metric" ? `${fmt(r.rafter / 0.3937007874 / 100, 2)} m` : ftin(r.rafter)],
      ["Roof area multiplier", fmt(r.mult, 3)],
      ["Est. roof surface area", `${fmt(sqftToDisplay(r.roofArea, u), 0)} ${areaUnit(u)}`],
    ]);
    record(id, "Roof pitch", `${pitchLabel(r.pitch)}:12 · ${fmt(r.angle, 1)}°`, r.slopeClass, input);
    return;
  }

  if (id === "boardfoot") {
    const v = requirePositive(form, ["thick", "width", "length", "qty"]);
    if (!v) return fail();
    const input = { thick: v.thick, width: v.width, length: v.length, qty: v.qty, price: num(form, "price") ?? 0 };
    const r = boardfoot(input);
    setResult(`${fmt(r.bf, 2)} bd ft`, [
      ["Est. lumber cost", money(r.cost)],
      ["Total length", `${fmt(r.linFt, 1)} lin ft`],
    ]);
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
    setResult(`${fmt(r.needWh, 0)} Wh`, [
      ["Energy used", `${fmt(r.usedWh, 0)} Wh`],
      ["Peak load", `${fmt(r.peakW, 0)} W`],
      ["Size tier", r.tier],
    ]);
    const models = form.querySelector("[data-models]");
    if (models) {
      models.innerHTML = r.models
        .map(
          (m) => `<article class="model ${m.best ? "best" : ""}">
            <h3>${m.name}</h3><span class="tag">${m.reason}</span>
            <p>${m.wh.toLocaleString()} Wh · ${m.w.toLocaleString()} W AC · ${m.surge.toLocaleString()} W surge</p>
            <button type="button" class="text-btn" data-ext="${m.url}">View on ${m.brand}</button>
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
  if (!scored.length) {
    setResult("Answer all 3 questions", []);
    lastSave = null;
    return;
  }
  setResult(scored[0].option.name, scored.map((s) => [`#${s.rank}`, s.option.name]));
  const models = form.querySelector("[data-models]");
  if (models) {
    models.innerHTML = scored
      .map(
        (s) => `<article class="model ${s.rank === 1 ? "best" : ""}">
          <h3>${s.option.name}</h3><span class="tag">${s.rank === 1 ? "Top match" : "#" + s.rank}</span>
          <p>${s.option.why}</p>
          <button type="button" class="text-btn" data-ext="${s.option.url}">Visit ${s.option.name}</button>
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
  // Once edited, the screen follows the draft rather than the saved job it was opened from.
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

function bindTool(id: ToolId, restored = false): void {
  const form = root.querySelector("#calc") as HTMLFormElement | null;
  if (!form) return;
  if (!restored) applyDraft(form, id);
  const run = () => {
    compute(form, id);
    if (!suppressHistory) saveDraft(form, id);
  };
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if ((e.key === "Enter" || e.keyCode === 13) && t instanceof HTMLInputElement) {
      e.preventDefault();
      run();
      t.blur();
    }
  });
  form.addEventListener("input", run);
  form.addEventListener("change", run);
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
}

function render(): void {
  flushHistory();
  settings = loadSettings();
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

  root.innerHTML = `<div class="shell ${screen.kind !== "tab" ? "pushed" : ""}">${body}${tabBar()}</div>`;
  writeHash();
  bind();
  if (screen.kind === "tool") {
    bindTool(screen.id, Boolean(screen.restore));
    showCalculatorBanner().catch(() => undefined);
  } else {
    hideBanner().catch(() => undefined);
  }
}

function push(screen: Screen): void {
  stacks[tab].push(screen);
  haptic("light");
  render();
}

function pop(): boolean {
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

function bind(): void {
  root.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = (btn as HTMLElement).dataset.tab as Tab;
      // Re-tapping the active tab pops its stack back to the root screen.
      if (next === tab && stacks[tab].length > 1) stacks[tab] = [{ kind: "tab", tab }];
      tab = next;
      haptic("light");
      render();
    });
  });
  root.querySelectorAll("[data-open-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      tab = "tools";
      stacks.tools = [{ kind: "tab", tab: "tools" }, { kind: "tool", id: (btn as HTMLElement).dataset.openTool as ToolId }];
      haptic("light");
      render();
    });
  });
  root.querySelector("[data-back]")?.addEventListener("click", () => pop());
  root.querySelectorAll("[data-save]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!lastSave) {
        toast("Fix the inputs before saving");
        return;
      }
      const now = Date.now();
      upsertSaved({ ...lastSave, id: newId(), createdAt: now, updatedAt: now });
      haptic("success");
      toast("Saved");
    });
  });
  root.querySelectorAll("[data-share-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      haptic("light");
      shareText(lastShare.title, lastShare.text || "JobsiteYard calculation");
    });
  });
  root.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      deleteSaved((btn as HTMLElement).dataset.delete!);
      haptic("medium");
      render();
    });
  });
  root.querySelectorAll("[data-rename]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.rename!;
      const job = loadSaved().find((j) => j.id === id);
      const title = window.prompt("Rename job", job?.title || "");
      if (title != null) {
        renameSaved(id, title);
        render();
      }
    });
  });
  root.querySelectorAll("[data-share-saved]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const job = loadSaved().find((j) => j.id === (btn as HTMLElement).dataset.shareSaved);
      if (job) shareText(job.title, `${job.title}\n${job.summary}\n${job.detail}`);
    });
  });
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
    btn.addEventListener("click", () => {
      tab = "settings";
      push({ kind: "legal", page: (btn as HTMLElement).dataset.legal as "privacy" | "terms" });
    });
  });
  root.querySelector("[data-support]")?.addEventListener("click", () => openExternal("mailto:support@jobsiteyard.com"));
  root.querySelector("[data-rate]")?.addEventListener("click", () => rateApp());
  root.querySelector("[data-privacy-choices]")?.addEventListener("click", async () => {
    const ok = await showPrivacyChoices();
    if (!ok) toast("Ad privacy choices are available in the installed app");
  });
  root.querySelectorAll("[data-setting]").forEach((el) => {
    el.addEventListener("change", () => {
      const key = (el as HTMLElement).dataset.setting as keyof Settings;
      if (key === "haptics") settings.haptics = (el as HTMLInputElement).checked;
      else if (key === "units") settings.units = (el as HTMLSelectElement).value === "metric" ? "metric" : "imperial";
      else if (key === "wastePct") settings.wastePct = Math.max(0, Number((el as HTMLInputElement).value) || 0);
      else if (key === "readyMixPrice") settings.readyMixPrice = Math.max(0, Number((el as HTMLInputElement).value) || 0);
      saveSettings(settings);
      haptic("light");
      toast("Settings saved");
    });
  });
  let versionTaps = 0;
  let versionTapTimer = 0;
  root.querySelector("[data-version-tap]")?.closest(".setting")?.addEventListener("click", () => {
    versionTaps++;
    window.clearTimeout(versionTapTimer);
    versionTapTimer = window.setTimeout(() => (versionTaps = 0), 1500);
    if (versionTaps >= 5) {
      versionTaps = 0;
      const pre = root.querySelector("[data-testid=ad-diag]") as HTMLElement | null;
      if (pre) {
        pre.textContent = "Ad diagnostics\n" + adDiagnostics();
        pre.hidden = false;
        pre.scrollIntoView({ block: "nearest" });
      }
    }
  });
  root.querySelectorAll("[data-ext]").forEach((btn) => {
    btn.addEventListener("click", () => openExternal((btn as HTMLElement).dataset.ext!));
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
    if (document.documentElement.classList.contains("kb-open") && el && el.tagName === "INPUT") {
      el.blur();
      return true;
    }
    return pop();
  });
  initKeyboardWatch();
  onKeyboardChange((open) => {
    setKeyboardOpen(open).catch(() => undefined);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushHistory();
  });
  bindSwipeBack();
  render();
}
