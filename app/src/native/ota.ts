import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { CapacitorUpdater } from "@capgo/capacitor-updater";
import { decideOta, OTA_MANIFEST_URL } from "./ota-core";

export interface OtaStatus {
  /** Native binary version (from the store build). */
  native: string;
  /** Bundle running now. Equals the native version when running the built-in bundle. */
  bundle: string;
  builtin: boolean;
  /** Bundle queued for the next launch, if any. */
  next: string | null;
  lastCheck: string;
}

let status: OtaStatus | null = null;
let checking: Promise<void> | null = null;
let lastCheckAt = 0;
const MIN_CHECK_INTERVAL_MS = 60_000;

export function otaStatus(): OtaStatus | null {
  return status;
}

async function readStatus(): Promise<OtaStatus> {
  const cur = await CapacitorUpdater.current();
  let next: string | null = null;
  try {
    const n = await CapacitorUpdater.getNextBundle();
    next = n ? n.version : null;
  } catch {
    next = null;
  }
  const builtin = cur.bundle.id === "builtin" || cur.bundle.version === "builtin";
  status = {
    native: cur.native,
    bundle: builtin ? cur.native : cur.bundle.version,
    builtin,
    next,
    lastCheck: status?.lastCheck ?? "",
  };
  return status;
}

async function fetchManifest(): Promise<unknown> {
  // Cache-bust so GitHub Pages' 10-minute CDN cache never hides a fresh release for long.
  const res = await fetch(`${OTA_MANIFEST_URL}?t=${Math.floor(Date.now() / 60000)}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
  return await res.json();
}

// Only explicitly enabled Android production builds may poll. Older iOS
// binaries also read this feed, so keep publishing paused until migration.
export function allowsOta(platform: string, enabled: string | undefined, testAds: string | undefined, debug: boolean): boolean {
  return platform === "android" && enabled === "1" && (!testAds || testAds === "0") && !debug;
}

function eligible(): boolean {
  return allowsOta(Capacitor.getPlatform(), import.meta.env.VITE_ANDROID_OTA,
    import.meta.env.VITE_ADS_TEST, import.meta.env.DEV || Boolean((Capacitor as { DEBUG?: boolean }).DEBUG));
}

async function runCheck(): Promise<void> {
  const s = await readStatus();
  let raw: unknown;
  try {
    raw = await fetchManifest();
  } catch (e) {
    s.lastCheck = "offline or manifest unavailable";
    return;
  }
  const failed: string[] = [];
  try {
    const list = await CapacitorUpdater.list();
    for (const b of list.bundles) if (b.status === "error") failed.push(b.version);
  } catch {
    /* ignore */
  }
  try {
    const f = await CapacitorUpdater.getFailedUpdate();
    if (f?.bundle?.version) failed.push(f.bundle.version);
  } catch {
    /* ignore */
  }
  const decision = decideOta(raw, {
    nativeVersion: s.native,
    currentBundleVersion: s.bundle,
    nextBundleVersion: s.next,
    failedVersions: failed,
  });
  if (!decision.apply) {
    s.lastCheck = decision.reason;
    return;
  }
  const m = decision.manifest;
  try {
    // The native plugin downloads over HTTPS and refuses the bundle if its SHA-256 differs.
    const bundle = await CapacitorUpdater.download({ url: m.url, version: m.version, checksum: m.checksum });
    // Queue it: applied when the app next goes to the background or is relaunched, never mid-use.
    await CapacitorUpdater.next({ id: bundle.id });
    s.next = bundle.version;
    s.lastCheck = `downloaded ${bundle.version}, applies on next launch`;
  } catch (e) {
    s.lastCheck = `download failed: ${e instanceof Error ? e.message : String(e)}`;
  }
}

/** Check for an OTA bundle. Safe to call often; checks are throttled and never throw. */
export function checkForOtaUpdate(force = false): Promise<void> {
  if (!Capacitor.isNativePlatform() || !eligible()) return Promise.resolve();
  if (checking) return checking;
  if (!force && Date.now() - lastCheckAt < MIN_CHECK_INTERVAL_MS) return Promise.resolve();
  lastCheckAt = Date.now();
  checking = runCheck()
    .catch(() => undefined)
    .then(() => undefined)
    .finally(() => {
      checking = null;
    });
  return checking;
}

/**
 * Called first thing at startup. notifyAppReady() tells the updater plugin the bundle booted;
 * without it the plugin rolls back to the previous good bundle. Then checks for updates in the
 * background, and again whenever the app returns to the foreground.
 */
export async function initOta(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    /* plugin missing: nothing to confirm */
  }
  if (!eligible()) return;
  void checkForOtaUpdate(true);
  App.addListener("resume", () => void checkForOtaUpdate()).catch(() => undefined);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void checkForOtaUpdate();
  });
}

/** Short label for the hidden diagnostics panel in Settings. */
export async function otaDiagnostics(): Promise<string> {
  if (!Capacitor.isNativePlatform()) return "OTA: web preview (not applicable)";
  if (!eligible()) return "OTA: disabled for this build";
  try {
    const s = await readStatus();
    return `OTA: native ${s.native}, bundle ${s.bundle}${s.builtin ? " (built-in)" : ""}${s.next ? `, next ${s.next}` : ""}\nlast check: ${s.lastCheck || "pending"}`;
  } catch (e) {
    return "OTA: unavailable";
  }
}
