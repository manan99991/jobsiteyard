import { expect, it, vi } from "vitest";
import { allowsOta, checkForOtaUpdate, initOta } from "../../app/src/native/ota";
const ready = vi.hoisted(() => vi.fn());
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => "ios" } }));
vi.mock("@capacitor/app", () => ({ App: {} }));
vi.mock("@capgo/capacitor-updater", () => ({ CapacitorUpdater: { notifyAppReady: ready } }));
it("requires explicit production Android opt-in", () => {
  expect(allowsOta("android","1",undefined,false)).toBe(true);
  expect(allowsOta("android",undefined,undefined,false)).toBe(false);
  expect(allowsOta("android","1","1",false)).toBe(false);
  expect(allowsOta("android","1","0",true)).toBe(false);
  expect(allowsOta("ios","1","0",false)).toBe(false);
});
it("confirms readiness without polling on iOS, even on forced refresh", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  try {
    await initOta();
    await checkForOtaUpdate(true);
    expect(ready).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); }
});
