// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { flushLeads, getLead } from "../../app/src/leads";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it.each([
  { consentAgree: true, consentShare: false },
  { consentAgree: false, consentShare: true },
  { consentAgree: true },
])("blocks queued delivery without both consent flags: %o", async (flags) => {
  const send = vi.fn().mockRejectedValue(new Error("unexpected request"));
  vi.stubGlobal("fetch", send);
  localStorage.setItem("jsy.leads.v1", JSON.stringify([
    { id: "test", status: "queued", contactBy: ["email"], attempts: 0, ...flags },
  ]));
  await flushLeads();
  expect(send).not.toHaveBeenCalled();
  expect(getLead("test")).toMatchObject({ status: "failed", attempts: 0 });
});
