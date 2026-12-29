import { Capacitor, CapacitorHttp } from "@capacitor/core";
import type { ToolId } from "./data/tools";

/** FormSubmit endpoint used by jobsiteyard.com (delivers to the JobsiteYard leads inbox). Secondary sender. */
export const LEAD_ENDPOINT = "https://formsubmit.co/ajax/80d4e7c60a9b2b49782177cb194f06a1";
/** Web3Forms is the primary sender. The access key is public by design and selects the destination inbox. Empty until the key is issued. */
export const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
export const WEB3FORMS_ACCESS_KEY = "c58a5464-a465-4d75-bd46-1e30d9581a5d";

/** Local previews (vite preview on 127.0.0.1, or localhost with a dev port) must never send real leads. Native apps use https://localhost or capacitor://localhost with no port, so they are not blocked. */
export function localPreviewBlocksForms(): boolean {
  if (typeof location === "undefined") return false;
  // Playwright sets navigator.webdriver. Those requests are intercepted by the test fixture, so the mocked lead tests can still exercise delivery.
  if (typeof navigator !== "undefined" && navigator.webdriver) return false;
  const host = location.hostname;
  const port = location.port;
  if (host === "127.0.0.1" || host === "::1" || host === "[::1]") return true;
  if (host === "localhost" && port !== "" && port !== "80" && port !== "443") return true;
  return false;
}

export const SUPPORT_EMAIL = "support@jobsiteyard.com";

type FormOverride = { web3Key?: string; web3Url?: string; formsubmit?: string };
function formConfig(): { web3Key: string; web3Url: string; formsubmit: string } {
  const o = (globalThis as { __JY_FORMS__?: FormOverride }).__JY_FORMS__ || {};
  return {
    web3Key: o.web3Key ?? WEB3FORMS_ACCESS_KEY,
    web3Url: o.web3Url ?? WEB3FORMS_ENDPOINT,
    formsubmit: o.formsubmit ?? LEAD_ENDPOINT,
  };
}
export const TERMS_VERSION = "2026-12-29";
export const CONSENT_VERSION = "lead-consent-v1";

export const CONSENT_AGREE =
  "I'm 18 or older and agree to the Terms and Privacy Policy. I understand JobsiteYard is a referral service, not a contractor.";
export const CONSENT_SHARE =
  "Share my request and contact details with up to 3 independent local contractors, who may contact me about this request by phone call, text message or email, including calls or texts made using automated technology. Consent is not a condition of any purchase. Message and data rates may apply. I can reply STOP or withdraw consent at any time.";
export const REFERRAL_NOTICE =
  "JobsiteYard is a free referral service, not a contractor. We only pass along potential contacts. We don't do, supervise or guarantee any work and aren't responsible for any work, quality, pricing or outcome after a referral. We use your details only as you provided and agreed to, and share them only with your consent.";

export type LeadStatus = "queued" | "sending" | "sent" | "failed";

export interface Lead {
  id: string;
  ref: string;
  createdAt: string;
  toolId: ToolId;
  trade: string;
  estimate: string;
  jobType: string;
  zip: string;
  timing: string;
  notes: string;
  name: string;
  phone: string;
  email: string;
  contactBy: string[];
  consentAgree: boolean;
  consentShare: boolean;
  consentAt: string;
  termsVersion: string;
  consentVersion: string;
  appVersion: string;
  platform: string;
  test?: boolean;
  status: LeadStatus;
  attempts: number;
  lastError?: string;
  sentAt?: string;
}

const KEY = "jsy.leads.v1";
const CONTACT_KEY = "jsy.lead-contact.v1";

export const TRADE: Record<ToolId, string> = {
  concrete: "Concrete",
  gravel: "Gravel delivery",
  asphalt: "Paving",
  dirt: "Excavation",
  mulch: "Landscaping",
  stairs: "Carpentry (stairs)",
  roof: "Roofing",
  boardfoot: "Carpentry / lumber",
  solar: "Solar / backup power",
  software: "Trade software",
};

/** How the pros are described on the result screen ("up to 3 roofing pros near you"). */
export const PRO_NOUN: Record<ToolId, string> = {
  concrete: "concrete",
  gravel: "gravel & hauling",
  asphalt: "paving",
  dirt: "excavation",
  mulch: "landscaping",
  stairs: "carpentry",
  roof: "roofing",
  boardfoot: "carpentry",
  solar: "solar & backup power",
  software: "",
};

export const JOB_TYPES: Record<ToolId, string[]> = {
  concrete: ["Garage / shop floor", "Driveway", "Patio", "Footings", "Sidewalk", "Other"],
  gravel: ["Driveway", "Base / pad", "Drainage", "Landscaping", "Other"],
  asphalt: ["Driveway", "Parking lot", "Patch / repair", "Sealcoat", "Other"],
  dirt: ["Excavation", "Backfill / grading", "Haul-off", "Site prep", "Other"],
  mulch: ["Garden beds", "Playground", "Delivery & install", "Other"],
  stairs: ["Deck stairs", "Interior stairs", "Porch steps", "Other"],
  roof: ["Replacement", "Repair", "New build", "Inspection", "Other"],
  boardfoot: ["Lumber supply", "Custom carpentry", "Deck / framing", "Other"],
  solar: ["Backup power install", "Solar panels", "Generator hookup", "Other"],
  software: ["Other"],
};

export const TIMINGS = ["ASAP", "Within 2 weeks", "This month", "Just pricing"];

export function loadLeads(): Lead[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveLeads(list: Lead[]): void {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
}

function update(id: string, patch: Partial<Lead>): Lead | null {
  const list = loadLeads();
  const i = list.findIndex((l) => l.id === id);
  if (i < 0) return null;
  list[i] = { ...list[i], ...patch };
  saveLeads(list);
  return list[i];
}

export function getLead(id: string): Lead | null {
  return loadLeads().find((l) => l.id === id) || null;
}

export function deleteLeadLocal(id: string): void {
  saveLeads(loadLeads().filter((l) => l.id !== id));
}

export function rememberedContact(): { name: string; phone: string; email: string; zip: string } {
  try {
    return { name: "", phone: "", email: "", zip: "", ...JSON.parse(localStorage.getItem(CONTACT_KEY) || "{}") };
  } catch {
    return { name: "", phone: "", email: "", zip: "" };
  }
}

export function newRef(): string {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return "JY-" + String(10000 + (n[0] % 90000));
}

export function digits(s: string): string {
  return s.replace(/\D/g, "");
}

export function validZip(z: string): boolean {
  return /^\d{5}$/.test(z.trim());
}
export function formatUsPhone(raw: string): string {
  let d = digits(raw);
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length === 0) return "";
  if (d.length < 4) return d;
  if (d.length < 7) return "(" + d.slice(0, 3) + ") " + d.slice(3);
  return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
}

export function validPhone(p: string): boolean {
  const d = digits(p);
  return d.length === 10 || (d.length === 11 && d.startsWith("1"));
}
export function validEmail(e: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
}

/** Store a new lead locally (status queued), then try to send it. */
export async function createLead(input: Omit<Lead, "id" | "ref" | "createdAt" | "status" | "attempts">): Promise<Lead> {
  const lead: Lead = {
    ...input,
    id: crypto.randomUUID(),
    ref: newRef(),
    createdAt: new Date().toISOString(),
    status: "queued",
    attempts: 0,
  };
  saveLeads([lead, ...loadLeads()]);
  try {
    localStorage.setItem(CONTACT_KEY, JSON.stringify({ name: lead.name, phone: lead.phone, email: lead.email, zip: lead.zip }));
  } catch {
    /* ignore */
  }
  return (await sendLead(lead.id)) || lead;
}

function payload(l: Lead): Record<string, string> {
  const subject = `${l.test ? "TEST " : ""}New JobsiteYard lead: ${l.trade} ${l.zip}`;
  const p: Record<string, string> = {
    _subject: subject,
    _template: "table",
    _captcha: "false",
    reference: l.ref,
    test_submission: l.test ? "YES - TEST, not a real customer" : "no",
    trade: l.trade,
    calculator: l.toolId,
    job_type: l.jobType,
    estimate: l.estimate,
    zip: l.zip,
    timing: l.timing,
    notes: l.notes || "(none)",
    name: l.name,
    phone: l.phone || "(not given)",
    email: l.email || "(not given)",
    contact_by: l.contactBy.join(", "),
    consent_terms_18plus: l.consentAgree ? "yes" : "no",
    consent_share_with_contractors: l.consentShare ? "yes" : "no",
    consent_timestamp: l.consentAt,
    terms_version: l.termsVersion,
    consent_version: l.consentVersion,
    consent_text_terms: CONSENT_AGREE,
    consent_text_share: CONSENT_SHARE,
    submitted_at: l.createdAt,
    app_version: l.appVersion,
    platform: l.platform,
  };
  if (l.email && validEmail(l.email)) {
    p._replyto = l.email;
    p._autoresponse = `Thanks ${l.name.split(" ")[0] || ""} — we got your JobsiteYard request ${l.ref} (${l.trade}, ZIP ${l.zip}). ${
      l.consentShare
        ? "We'll look for up to 3 independent local contractors. If we find a match, they may contact you about this request using the details you gave us. We can't guarantee that a contractor will respond."
        : "You didn't ask us to share your details with contractors, so we won't pass them on."
    } JobsiteYard is a referral service, not a contractor, and isn't responsible for any work. To withdraw consent or delete your request, email support@jobsiteyard.com with your reference number.`;
  }
  return p;
}

let flushing = false;

/** Try to deliver one lead. Primary is Web3Forms when a key is configured, then FormSubmit. Returns the updated lead. */
export async function sendLead(id: string): Promise<Lead | null> {
  const lead = getLead(id);
  if (!lead || lead.status === "sent") return lead;
  // Retries read persisted records directly, without the form's checkbox validation.
  if (lead.consentAgree !== true || lead.consentShare !== true) {
    return update(id, { status: "failed", lastError: "Consent missing. Please submit a new request." });
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return update(id, { status: "queued", lastError: "offline" });
  }
  update(id, { status: "sending", attempts: lead.attempts + 1 });
  const body = payload(lead);
  const cfg = formConfig();
  const errors: string[] = [];
  if (cfg.web3Key) {
    const primary = await postJson(cfg.web3Url, {
      access_key: cfg.web3Key,
      subject: body._subject,
      from_name: "JobsiteYard",
      ...body,
    });
    if (primary.ok) return update(id, { status: "sent", sentAt: new Date().toISOString(), lastError: undefined });
    errors.push("primary: " + primary.message);
  }
  const secondary = await postJson(cfg.formsubmit, body, true);
  if (secondary.ok) return update(id, { status: "sent", sentAt: new Date().toISOString(), lastError: undefined });
  errors.push("secondary: " + secondary.message);
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  return update(id, { status: offline ? "queued" : "failed", lastError: errors.join("; ") });
}

async function postJson(url: string, data: Record<string, string>, formsubmit = false): Promise<{ ok: boolean; message: string }> {
  if (localPreviewBlocksForms()) return { ok: false, message: "local preview blocked form delivery" };
  try {
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.request({
        method: "POST",
        url,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(formsubmit ? { Referer: "https://jobsiteyard.com/app/", Origin: "https://jobsiteyard.com" } : {}),
        },
        data,
        connectTimeout: 15000,
        readTimeout: 15000,
      });
      const parsed = typeof res.data === "string" ? safeJson(res.data) : (res.data as { success?: unknown; message?: string });
      const ok = res.status >= 200 && res.status < 300 && isSuccess(parsed);
      return { ok, message: parsed?.message || "HTTP " + res.status };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const parsed = await res.json().catch(() => ({}));
    const ok = res.ok && isSuccess(parsed);
    return { ok, message: parsed?.message || "HTTP " + res.status };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

function isSuccess(data: { success?: unknown } | null | undefined): boolean {
  return data?.success === true || String(data?.success) === "true";
}

function safeJson(s: string): { success?: unknown; message?: string } {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

/** Retry every lead that has not been delivered yet. */
export async function flushLeads(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    for (const l of loadLeads()) {
      if (l.status === "sent") continue;
      if (l.status === "sending" && l.attempts > 0) update(l.id, { status: "failed" });
      await sendLead(l.id);
    }
  } finally {
    flushing = false;
  }
}

export function pendingLeads(): number {
  return loadLeads().filter((l) => l.status !== "sent").length;
}
