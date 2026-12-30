import { test as base, expect, type Route } from "@playwright/test";

async function mockFormEndpoint(route: Route) {
  if (route.request().method() === "OPTIONS") {
    await route.fulfill({
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "POST, OPTIONS",
      },
    });
    return;
  }
  await route.abort();
}

export const test = base.extend({
  page: async ({ page, context }, use) => {
    // Never allow real third-party traffic, including new lead providers.
    await context.route("**/*", route => new URL(route.request().url()).origin === "http://127.0.0.1:4173"
      ? route.continue() : route.abort());
    await context.route(/https:\/\/(api\.)?web3forms\.com\//, mockFormEndpoint);
    await context.route(/https:\/\/formsubmit\.co\//, mockFormEndpoint);
    await page.route(/https:\/\/(api\.)?web3forms\.com\//, mockFormEndpoint);
    await page.route(/https:\/\/formsubmit\.co\//, mockFormEndpoint);
    await use(page);
  },
});

export { expect };
export type { Page } from "@playwright/test";
