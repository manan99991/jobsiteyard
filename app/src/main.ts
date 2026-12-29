import "./styles.css";
import { bootNative } from "./native/bridge";
import { initAds } from "./native/ads";
import { refreshIfShowing, startApp } from "./ui/app";
import { flushLeads, pendingLeads } from "./leads";
import { initOta } from "./native/ota";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

async function retryLeads(): Promise<void> {
  if (!pendingLeads()) return;
  await flushLeads().catch(() => undefined);
  refreshIfShowing("leads");
  refreshIfShowing("quote");
  refreshIfShowing("settings");
}

async function main(): Promise<void> {
  // Confirm this bundle booted (OTA rollback safety) and look for a newer web bundle.
  await initOta().catch(() => undefined);
  await bootNative();
  startApp(document.getElementById("app")!);
  initAds().catch(() => undefined);
  // Quote requests saved while offline (or when the server could not be reached) are retried.
  window.addEventListener("online", () => void retryLeads());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void retryLeads();
  });
  if (Capacitor.isNativePlatform()) App.addListener("resume", () => void retryLeads()).catch(() => undefined);
  window.setTimeout(() => void retryLeads(), 3000);
}

main();
