// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

type Cb = (info: Record<string, unknown>) => void;
const listeners: Record<string, Cb> = {};
const calls: string[] = [];
const mock = {
  requestConsentInfo: vi.fn(async () => ({ status: "NOT_REQUIRED", canRequestAds: true, isConsentFormAvailable: false })),
  showConsentForm: vi.fn(async () => undefined),
  showPrivacyOptionsForm: vi.fn(async () => undefined),
  trackingAuthorizationStatus: vi.fn(async () => ({ status: "authorized" })),
  requestTrackingAuthorization: vi.fn(async () => undefined),
  initialize: vi.fn(async () => undefined),
  showBanner: vi.fn(async () => void calls.push("show")),
  hideBanner: vi.fn(async () => void calls.push("hide")),
  resumeBanner: vi.fn(async () => void calls.push("resume")),
  removeBanner: vi.fn(async () => void calls.push("remove")),
  addListener: vi.fn(async (ev: string, cb: Cb) => {
    listeners[ev] = cb;
  }),
};

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => true,
    getPlatform: () => "ios",
    isPluginAvailable: () => true,
    DEBUG: true,
  },
  registerPlugin: () => mock,
}));

const adH = () => document.documentElement.style.getPropertyValue("--ad-h");

describe("banner lifecycle", () => {
  beforeEach(() => {
    document.body.innerHTML = '<nav id="tabbar" style="height:58px"></nav>';
  });

  it("creates once, hides on leave, resumes on return, reserves height even when native reports 0", async () => {
    const ads = await import("../../app/src/native/ads");
    await ads.showCalculatorBanner();
    expect(calls).toEqual(["show"]);
    listeners.bannerAdSizeChanged({ width: 390, height: 0 });
    listeners.bannerAdLoaded({});
    expect(parseInt(adH())).toBeGreaterThanOrEqual(50);
    listeners.bannerAdSizeChanged({ width: 390, height: 61 });
    expect(adH()).toBe("61px");

    await ads.hideBanner();
    expect(calls.at(-1)).toBe("hide");
    expect(adH()).toBe("0px");

    await ads.showCalculatorBanner();
    expect(calls.at(-1)).toBe("resume");
    expect(calls.filter((c) => c === "show")).toHaveLength(1);
    expect(adH()).toBe("61px");

    await ads.setKeyboardOpen(true);
    expect(calls.at(-1)).toBe("hide");
    expect(adH()).toBe("0px");
    await ads.setKeyboardOpen(false);
    expect(calls.at(-1)).toBe("resume");
    expect(adH()).toBe("61px");

    listeners.bannerAdFailedToLoad({ code: 3, message: "No fill" });
    expect(adH()).toBe("0px");
    expect(ads.adDiagnostics()).toContain("code 3 No fill");
    await ads.hideBanner();
    await ads.showCalculatorBanner();
    expect(calls.at(-1)).toBe("show");
  });
});

describe("consent before banner requests", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    sessionStorage.clear();
    calls.length = 0;
  });

  it.each([false, true])("blocks ads on consent lookup failure (cached SDK: %s)", async (cached) => {
    if (cached) sessionStorage.setItem("jsy-ads-init", "1");
    mock.requestConsentInfo.mockRejectedValueOnce(new Error("offline"));
    const ads = await import("../../app/src/native/ads");
    await ads.showCalculatorBanner();
    expect(mock.showBanner).not.toHaveBeenCalled();
    expect(mock.initialize).not.toHaveBeenCalled();
    expect(mock.requestTrackingAuthorization).not.toHaveBeenCalled();
  });

  it("does not resume an old banner after privacy choices change", async () => {
    const ads = await import("../../app/src/native/ads");
    await ads.showCalculatorBanner();
    await ads.hideBanner();
    mock.requestConsentInfo.mockResolvedValueOnce({ status: "REQUIRED", canRequestAds: false, isConsentFormAvailable: false });
    expect(await ads.showPrivacyChoices()).toBe(true);
    await ads.showCalculatorBanner();
    expect(mock.resumeBanner).not.toHaveBeenCalled();
    expect(mock.showBanner).toHaveBeenCalledTimes(1);
  });
});
