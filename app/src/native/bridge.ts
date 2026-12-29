import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Keyboard } from "@capacitor/keyboard";
import { Share } from "@capacitor/share";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { loadSettings } from "../store";

export const APP_VERSION = "1.3.0";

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

let chromeKey = "";

/** Status bar to match the screen: light icons on dark backgrounds (hero, dark mode), dark icons on light. */
export async function setChrome(darkBackground: boolean, color: string): Promise<void> {
  if (!isNative()) return;
  const key = darkBackground + color;
  if (key === chromeKey) return;
  chromeKey = key;
  try {
    await StatusBar.setStyle({ style: darkBackground ? Style.Dark : Style.Light });
    if (platform() === "android") await StatusBar.setBackgroundColor({ color });
  } catch {
    /* plugin optional in web preview */
  }
}

/** Close the on-screen keyboard (blur first so the WebView gives the space back). */
export function hideKeyboard(): void {
  const el = document.activeElement as HTMLElement | null;
  if (el && el !== document.body && typeof el.blur === "function") el.blur();
  if (isNative()) Keyboard.hide().catch(() => undefined);
}

/** Share a generated PDF: native share sheet on the phone, a download in a browser. */
export async function sharePdf(fileName: string, bytes: Uint8Array, title: string): Promise<boolean> {
  try {
    if (isNative()) {
      let s = "";
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      const res = await Filesystem.writeFile({ path: fileName, data: btoa(s), directory: Directory.Cache });
      hideKeyboard();
      await Share.share({ title, dialogTitle: title, files: [res.uri] });
      return true;
    }
    const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Closing the share sheet without picking an app is not an error.
    if (/cancel/i.test(msg)) return true;
    return false;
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
  // Close the keyboard first: presenting the share sheet over an open keyboard could leave the
  // WebView sized for the keyboard after the sheet closed (a blank strip at the bottom).
  hideKeyboard();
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
  if (url.startsWith("mailto:") || url.startsWith("tel:")) {
    if (isNative()) {
      window.open(url, "_system");
      return;
    }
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
