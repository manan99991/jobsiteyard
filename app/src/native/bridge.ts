import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Keyboard } from "@capacitor/keyboard";
import { Share } from "@capacitor/share";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { loadSettings } from "../store";

export const APP_VERSION = "1.1.0";

export function isNative(): boolean {
  return Capacitor.isNativePlatform();
}

export function platform(): string {
  return Capacitor.getPlatform();
}

export async function bootNative(): Promise<void> {
  document.documentElement.classList.toggle("is-native", isNative());
  document.documentElement.dataset.platform = platform();
  if (!isNative()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    if (platform() === "android") {
      await StatusBar.setBackgroundColor({ color: "#090E1A" });
    }
  } catch {
    /* plugin optional in web preview */
  }
  try {
    await Keyboard.setAccessoryBarVisible({ isVisible: true });
  } catch {
    /* ignore */
  }
  try {
    await SplashScreen.hide();
  } catch {
    /* ignore */
  }
}

export async function haptic(kind: "light" | "medium" | "success" = "light"): Promise<void> {
  if (!loadSettings().haptics) return;
  if (!isNative()) return;
  try {
    if (kind === "success") await Haptics.notification({ type: NotificationType.Success });
    else await Haptics.impact({ style: kind === "medium" ? ImpactStyle.Medium : ImpactStyle.Light });
  } catch {
    /* ignore */
  }
}

export async function shareText(title: string, text: string): Promise<void> {
  try {
    if (isNative()) {
      await Share.share({ title, text, dialogTitle: title });
      return;
    }
  } catch {
    /* fall through */
  }
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return;
    } catch {
      /* cancelled */
    }
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* ignore */
  }
}

export async function openExternal(url: string): Promise<void> {
  if (url.startsWith("mailto:")) {
    window.location.href = url;
    return;
  }
  try {
    if (isNative()) {
      await Browser.open({ url });
      return;
    }
  } catch {
    /* fall through */
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

export async function rateApp(): Promise<void> {
  const p = platform();
  if (p === "android") {
    await openExternal("https://play.google.com/store/apps/details?id=com.jobsiteyard.app");
    return;
  }
  if (p === "ios") {
    await openExternal("https://apps.apple.com/search?term=JobsiteYard%20Contractor%20Tools");
    return;
  }
  await openExternal("https://jobsiteyard.com/");
}

export function onHardwareBack(handler: () => boolean): void {
  if (!isNative()) return;
  App.addListener("backButton", () => {
    const handled = handler();
    if (!handled) App.exitApp();
  });
}
