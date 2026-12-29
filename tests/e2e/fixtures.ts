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
    await context.route(/https:\/\/(api\.)?web3forms\.com\//, mockFormEndpoint);
    await context.route(/https:\/\/formsubmit\.co\//, mockFormEndpoint);
    await page.route(/https:\/\/(api\.)?web3forms\.com\//, mockFormEndpoint);
    await page.route(/https:\/\/formsubmit\.co\//, mockFormEndpoint);
    await use(page);
  },
});

export { expect };
export type { Page } from "@playwright/test";
