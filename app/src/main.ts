import "./styles.css";
import { bootNative } from "./native/bridge";
import { initAds } from "./native/ads";
import { startApp } from "./ui/app";

async function main(): Promise<void> {
  await bootNative();
  startApp(document.getElementById("app")!);
  initAds().catch(() => undefined);
}

main();
