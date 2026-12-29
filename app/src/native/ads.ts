import { Capacitor, registerPlugin } from "@capacitor/core";

type ConsentInfo = {
  isConsentFormAvailable?: boolean;
  status?: string;
  canRequestAds?: boolean;
  privacyOptionsRequirementStatus?: string;
};

type AdMobPlugin = {
  requestConsentInfo: () => Promise<ConsentInfo>;
  showConsentForm: () => Promise<unknown>;
  showPrivacyOptionsForm: () => Promise<unknown>;
  trackingAuthorizationStatus: () => Promise<{ status: string }>;
  requestTrackingAuthorization: () => Promise<unknown>;
  initialize: (opts: { initializeForTesting: boolean }) => Promise<unknown>;
  showBanner: (opts: Record<string, unknown>) => Promise<unknown>;
  hideBanner: () => Promise<unknown>;
  resumeBanner: () => Promise<unknown>;
  removeBanner: () => Promise<unknown>;
  addListener: (event: string, cb: (info: Record<string, unknown>) => void) => Promise<unknown>;
};

const UNITS = {
  android: { live: "ca-app-pub-2132194732587652/6185076764", test: "ca-app-pub-3940256099942544/9214589741" },
  ios: { live: "ca-app-pub-2132194732587652/4871995091", test: "ca-app-pub-3940256099942544/2435281174" },
};

const KEY_INIT = "jsy-ads-init";
const KEY_NPA = "jsy-ads-npa";
const CONSENT_TIMEOUT_MS = 8000;

let started = false;
let bannerVisible = false;
let bannerHiddenForKeyboard = false;
let lastMargin = -1;
let consentReady: Promise<{ npa: boolean; canRequest: boolean }> | null = null;
let wantBanner = false;
let listenersAdded = false;
let showSeq = 0;
let plugin: AdMobPlugin | null | undefined;

// ---- diagnostics (Settings → tap Version 5 times) ----
const diag: string[] = [];
let lastStatus = "not started";

function log(msg: string): void {
  const t = new Date();
  const stamp = `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}:${String(t.getSeconds()).padStart(2, "0")}`;
  diag.push(`${stamp} ${msg}`);
  if (diag.length > 30) diag.shift();
  try {
    console.log("[ads] " + msg);
  } catch {
    /* ignore */
  }
}

function status(s: string): void {
  lastStatus = s;
  log("status: " + s);
}

export function adDiagnostics(): string {
  const p = Capacitor.getPlatform();
  const head = [
    `platform: ${p}`,
    `ad unit: ${p === "ios" || p === "android" ? (isDebug() ? "Google test" : "live") : "none (web)"}`,
    `last status: ${lastStatus}`,
    `banner wanted: ${wantBanner}, visible: ${bannerVisible}, hidden for keyboard: ${bannerHiddenForKeyboard}`,
  ];
  return head.join("\n") + "\n--\n" + (diag.length ? diag.join("\n") : "(no ad events yet)");
}

function errText(e: unknown): string {
  if (e && typeof e === "object") {
    const o = e as { message?: string; code?: unknown; errorMessage?: string };
    return [o.code !== undefined ? "code " + String(o.code) : "", o.message || o.errorMessage || ""].filter(Boolean).join(" ") || JSON.stringify(e);
  }
  return String(e);
}

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(label + " timed out after " + ms + " ms")), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

function ssGet(k: string): string | null {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return null;
  }
}
function ssSet(k: string, v: string): void {
  try {
    sessionStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
}

function admob(): AdMobPlugin | null {
  if (plugin !== undefined) return plugin;
  if (!Capacitor.isNativePlatform()) return (plugin = null);
  if (!Capacitor.isPluginAvailable("AdMob")) {
    status("AdMob native plugin not available");
    return (plugin = null);
  }
  try {
    plugin = registerPlugin<AdMobPlugin>("AdMob");
  } catch (e) {
    status("AdMob plugin registration failed: " + errText(e));
    plugin = null;
  }
  return plugin;
}

function isDebug(): boolean {
  // VITE_ADS_TEST=1 forces Google's test ad units (used for device-farm QA builds).
  if ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ADS_TEST === "1") return true;
  return Boolean((Capacitor as unknown as { DEBUG?: boolean }).DEBUG);
}

function adUnit(): string | null {
  const p = Capacitor.getPlatform();
  if (p !== "ios" && p !== "android") return null;
  return isDebug() ? UNITS[p].test : UNITS[p].live;
}

function safeBottomInset(): number {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;bottom:0;width:0;visibility:hidden;pointer-events:none;height:env(safe-area-inset-bottom, 0px);";
  document.body.appendChild(probe);
  const h = probe.getBoundingClientRect().height || 0;
  probe.remove();
  return Math.round(h);
}

// Distance from the bottom safe-area edge to the top of the tab bar. Both native plugins measure the
// margin from the safe area (iOS safeAreaLayoutGuide; Android adds the system-bar inset itself), so
// the home-indicator / nav-bar inset must not be counted twice.
function tabAndSafeMargin(): number {
  const tab = document.getElementById("tabbar");
  const tabH = tab ? Math.round(tab.getBoundingClientRect().height) : 58;
  return Math.max(48, tabH - safeBottomInset());
}

function setAdPad(h: number): void {
  // The strip is reserved only while a loaded banner is wanted on a calculator screen.
  const px = wantBanner && bannerLoaded && !bannerHiddenForKeyboard ? Math.max(0, Math.round(h || 0)) : 0;
  document.documentElement.style.setProperty("--ad-h", px + "px");
  document.documentElement.classList.toggle("has-ad", px > 0);
}

async function gather(AdMob: AdMobPlugin): Promise<{ npa: boolean; canRequest: boolean }> {
  const platform = Capacitor.getPlatform();
  let info: ConsentInfo | null = null;
  try {
    info = await withTimeout(AdMob.requestConsentInfo(), CONSENT_TIMEOUT_MS, "requestConsentInfo");
    log(`consent: status=${info.status} formAvailable=${info.isConsentFormAvailable} canRequestAds=${info.canRequestAds}`);
    if (info.isConsentFormAvailable && info.status === "REQUIRED") {
      log("showing consent form");
      await AdMob.showConsentForm().catch((e) => log("consent form error: " + errText(e)));
      info = await withTimeout(AdMob.requestConsentInfo(), CONSENT_TIMEOUT_MS, "requestConsentInfo").catch(() => info);
      log(`consent after form: status=${info?.status} canRequestAds=${info?.canRequestAds}`);
    }
  } catch (e) {
    log("consent info failed (continuing): " + errText(e));
    info = null;
  }

  let npa = false;
  if (platform === "ios") {
    try {
      let t = await AdMob.trackingAuthorizationStatus();
      if (t.status === "notDetermined") {
        await AdMob.requestTrackingAuthorization();
        t = await AdMob.trackingAuthorizationStatus();
      }
      npa = t.status !== "authorized";
      log("tracking: " + t.status);
    } catch (e) {
      npa = true;
      log("tracking status failed: " + errText(e));
    }
  }

  const canRequest = !(info && info.canRequestAds === false);
  if (!canRequest) {
    status("consent says ads cannot be requested (canRequestAds=false)");
    return { npa, canRequest };
  }
  ssSet(KEY_NPA, npa ? "1" : "0");
  try {
    await AdMob.initialize({ initializeForTesting: isDebug() });
    ssSet(KEY_INIT, "1");
    status("SDK initialized");
  } catch (e) {
    status("initialize failed: " + errText(e));
  }
  return { npa, canRequest };
}

export async function initAds(): Promise<void> {
  const AdMob = admob();
  if (!AdMob) return;
  if (started) {
    if (consentReady) await consentReady;
    return;
  }
  started = true;
  consentReady = (async () => {
    if (ssGet(KEY_INIT) === "1") {
      try {
        const info = await withTimeout(AdMob.requestConsentInfo(), CONSENT_TIMEOUT_MS, "requestConsentInfo");
        if (info && info.canRequestAds === false) return { npa: ssGet(KEY_NPA) === "1", canRequest: false };
      } catch {
        /* continue */
      }
      return { npa: ssGet(KEY_NPA) === "1", canRequest: true };
    }
    return gather(AdMob);
  })();
  await consentReady;
}

// Anchored adaptive banners are 50–90 pt tall (about 15% of the width ratio on phones). Used when the
// native side reports a 0 height before layout, so the reserved strip is never missing.
function estimatedBannerHeight(): number {
  return Math.min(90, Math.max(50, Math.round((window.innerWidth / 320) * 50)));
}

let bannerCreated = false; // a native banner exists (possibly hidden) and can be resumed
let bannerLoaded = false;
let lastRealHeight = 0;

function applyPad(h: number): void {
  if (!wantBanner || bannerHiddenForKeyboard || !bannerLoaded) {
    setAdPad(0);
    return;
  }
  if (h > 0) lastRealHeight = h;
  setAdPad(h > 0 ? h : lastRealHeight || estimatedBannerHeight());
}

async function addListeners(AdMob: AdMobPlugin): Promise<void> {
  if (listenersAdded) return;
  listenersAdded = true;
  await AdMob.addListener("bannerAdSizeChanged", (size) => {
    const h = Number(size?.height) || 0;
    if (h > 0 || !wantBanner) applyPad(h);
  });
  await AdMob.addListener("bannerAdLoaded", () => {
    bannerLoaded = true;
    status("banner loaded");
    // Loaded after the user left the calculator or opened the keyboard: keep it out of sight.
    if (!wantBanner || bannerHiddenForKeyboard) AdMob.hideBanner().catch(() => undefined);
    applyPad(0);
  });
  await AdMob.addListener("bannerAdImpression", () => log("banner impression"));
  await AdMob.addListener("bannerAdFailedToLoad", (err) => {
    // No fill or an error: collapse the strip completely and remove the native view, so nothing
    // (not even an empty container) is left on screen.
    bannerCreated = false;
    bannerLoaded = false;
    bannerVisible = false;
    setAdPad(0);
    AdMob.removeBanner().catch(() => undefined);
    status("banner failed to load: " + errText(err));
  });
}

export async function showCalculatorBanner(): Promise<void> {
  const AdMob = admob();
  const unit = adUnit();
  if (!AdMob || !unit) {
    setAdPad(0);
    return;
  }
  wantBanner = true;
  const seq = ++showSeq;
  await initAds();
  const consent = consentReady ? await consentReady : { npa: false, canRequest: true };
  // The user may have left the calculator while consent / init was still running.
  if (!wantBanner || seq !== showSeq) return;
  if (!consent.canRequest) {
    setAdPad(0);
    return;
  }
  const margin = tabAndSafeMargin();
  try {
    await addListeners(AdMob);
    if (bannerCreated && margin === lastMargin) {
      if (bannerVisible) return;
      if (!bannerHiddenForKeyboard) {
        try {
          await AdMob.resumeBanner();
          bannerVisible = true;
          applyPad(0);
          log("banner resumed");
          return;
        } catch (e) {
          log("resume failed, re-creating: " + errText(e));
        }
      } else {
        return;
      }
    }
    if (bannerCreated) {
      await AdMob.removeBanner().catch(() => undefined);
      bannerCreated = false;
      bannerLoaded = false;
    }
    lastMargin = margin;
    status(`requesting banner (margin ${margin})`);
    await AdMob.showBanner({
      adId: unit,
      adSize: "ADAPTIVE_BANNER",
      position: "BOTTOM_CENTER",
      margin,
      isTesting: isDebug(),
      npa: consent.npa,
    });
    bannerCreated = true;
    bannerVisible = true;
    if (!wantBanner || bannerHiddenForKeyboard) {
      await AdMob.hideBanner().catch(() => undefined);
      bannerVisible = false;
    }
  } catch (e) {
    setAdPad(0);
    bannerVisible = false;
    status("showBanner failed: " + errText(e));
  }
}

/** Leaving a calculator: hide (not destroy) the banner so it can come straight back. */
export async function hideBanner(): Promise<void> {
  wantBanner = false;
  showSeq++;
  setAdPad(0);
  const AdMob = admob();
  bannerVisible = false;
  // Hide whenever a native banner exists, even if we believe it is already hidden: a load that
  // finished while leaving the screen must never stay on top of a non-calculator screen.
  if (!AdMob || !bannerCreated) return;
  try {
    await AdMob.hideBanner();
  } catch {
    /* ignore */
  }
}

/** Keep the native banner out of the way while the on-screen keyboard is up. */
export async function setKeyboardOpen(open: boolean): Promise<void> {
  bannerHiddenForKeyboard = open;
  const AdMob = admob();
  if (!AdMob || !bannerCreated) {
    applyPad(0);
    return;
  }
  try {
    if (open) {
      setAdPad(0);
      if (bannerVisible) await AdMob.hideBanner();
      bannerVisible = false;
    } else if (wantBanner) {
      await AdMob.resumeBanner();
      bannerVisible = true;
      applyPad(0);
    }
  } catch (e) {
    log("banner keyboard toggle failed: " + errText(e));
  }
}

export async function showPrivacyChoices(): Promise<boolean> {
  const AdMob = admob();
  if (!AdMob) return false;
  try {
    await AdMob.showPrivacyOptionsForm();
    return true;
  } catch (e) {
    log("privacy options form failed: " + errText(e));
    return false;
  }
}

export async function privacyChoicesRequired(): Promise<boolean> {
  const AdMob = admob();
  if (!AdMob) return false;
  try {
    const info = await withTimeout(AdMob.requestConsentInfo(), CONSENT_TIMEOUT_MS, "requestConsentInfo");
    return info.privacyOptionsRequirementStatus === "REQUIRED";
  } catch {
    return false;
  }
}
