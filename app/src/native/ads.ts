import { Capacitor, registerPlugin } from "@capacitor/core";

type AdMobPlugin = {
  requestConsentInfo: () => Promise<{
    isConsentFormAvailable?: boolean;
    status?: string;
    canRequestAds?: boolean;
    privacyOptionsRequirementStatus?: string;
  }>;
  showConsentForm: () => Promise<unknown>;
  showPrivacyOptionsForm: () => Promise<unknown>;
  trackingAuthorizationStatus: () => Promise<{ status: string }>;
  requestTrackingAuthorization: () => Promise<unknown>;
  initialize: (opts: { initializeForTesting: boolean }) => Promise<unknown>;
  showBanner: (opts: Record<string, unknown>) => Promise<unknown>;
  removeBanner: () => Promise<unknown>;
  addListener: (event: string, cb: (info: { height?: number }) => void) => Promise<unknown>;
};

const UNITS = {
  android: { live: "ca-app-pub-2132194732587652/6185076764", test: "ca-app-pub-3940256099942544/9214589741" },
  ios: { live: "ca-app-pub-2132194732587652/4871995091", test: "ca-app-pub-3940256099942544/2435281174" },
};

const KEY_INIT = "jsy-ads-init";
const KEY_NPA = "jsy-ads-npa";

let started = false;
let bannerVisible = false;
let lastMargin = -1;
let consentReady: Promise<{ npa: boolean; canRequest: boolean }> | null = null;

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
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return registerPlugin<AdMobPlugin>("AdMob");
  } catch {
    return null;
  }
}

function isDebug(): boolean {
  return Boolean((Capacitor as unknown as { DEBUG?: boolean }).DEBUG);
}

function adUnit(): string | null {
  const p = Capacitor.getPlatform();
  if (p !== "ios" && p !== "android") return null;
  return isDebug() ? UNITS[p].test : UNITS[p].live;
}

function tabAndSafeMargin(): number {
  const tab = document.getElementById("tabbar");
  const tabH = tab ? Math.round(tab.getBoundingClientRect().height) : 64;
  return Math.max(56, tabH);
}

function setAdPad(h: number): void {
  const px = Math.max(0, Math.round(h || 0));
  document.documentElement.style.setProperty("--ad-h", px + "px");
  document.documentElement.classList.toggle("has-ad", px > 0);
}

async function gather(AdMob: AdMobPlugin): Promise<{ npa: boolean; canRequest: boolean }> {
  const platform = Capacitor.getPlatform();
  let info: Awaited<ReturnType<AdMobPlugin["requestConsentInfo"]>> | null = null;
  try {
    info = await AdMob.requestConsentInfo();
    if (info.isConsentFormAvailable && info.status === "REQUIRED") {
      await AdMob.showConsentForm().catch(() => undefined);
      info = await AdMob.requestConsentInfo().catch(() => info);
    }
  } catch {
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
    } catch {
      npa = true;
    }
  }

  const canRequest = !(info && info.canRequestAds === false);
  if (canRequest) {
    ssSet(KEY_NPA, npa ? "1" : "0");
    await AdMob.initialize({ initializeForTesting: isDebug() });
    ssSet(KEY_INIT, "1");
  }
  return { npa, canRequest };
}

export async function initAds(): Promise<void> {
  const AdMob = admob();
  if (!AdMob || started) return;
  started = true;
  consentReady = (async () => {
    if (ssGet(KEY_INIT) === "1") {
      try {
        const info = await AdMob.requestConsentInfo();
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

export async function showCalculatorBanner(): Promise<void> {
  const AdMob = admob();
  const unit = adUnit();
  if (!AdMob || !unit) {
    setAdPad(0);
    return;
  }
  await initAds();
  const consent = consentReady ? await consentReady : { npa: false, canRequest: true };
  if (!consent.canRequest) {
    setAdPad(0);
    return;
  }
  const margin = tabAndSafeMargin();
  if (bannerVisible && lastMargin === margin) return;
  lastMargin = margin;
  try {
    await AdMob.addListener("bannerAdSizeChanged", (size) => setAdPad(size?.height || 0));
    await AdMob.addListener("bannerAdFailedToLoad", () => setAdPad(0));
    await AdMob.showBanner({
      adId: unit,
      adSize: "ADAPTIVE_BANNER",
      position: "BOTTOM_CENTER",
      margin,
      isTesting: isDebug(),
      npa: consent.npa,
    });
    bannerVisible = true;
  } catch {
    setAdPad(0);
    bannerVisible = false;
  }
}

export async function hideBanner(): Promise<void> {
  const AdMob = admob();
  setAdPad(0);
  bannerVisible = false;
  lastMargin = -1;
  if (!AdMob) return;
  try {
    await AdMob.removeBanner();
  } catch {
    /* ignore */
  }
}

export async function showPrivacyChoices(): Promise<boolean> {
  const AdMob = admob();
  if (!AdMob) return false;
  try {
    const info = await AdMob.requestConsentInfo();
    if (info.privacyOptionsRequirementStatus === "REQUIRED") {
      await AdMob.showPrivacyOptionsForm();
      return true;
    }
    await AdMob.showPrivacyOptionsForm().catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

export async function privacyChoicesRequired(): Promise<boolean> {
  const AdMob = admob();
  if (!AdMob) return false;
  try {
    const info = await AdMob.requestConsentInfo();
    return info.privacyOptionsRequirementStatus === "REQUIRED";
  } catch {
    return false;
  }
}
