import { expect, test } from "@playwright/test";

const TOOLS = [
  "concrete",
  "gravel",
  "asphalt",
  "dirt",
  "mulch",
  "stairs",
  "roof",
  "boardfoot",
  "solar",
  "software",
] as const;

test.beforeEach(async ({ page }) => {
  await page.goto("/#/tools");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/#/tools");
  await expect(page.getByTestId("tools-screen")).toBeVisible();
});

test("tab bar switches between Tools, Saved, Recent and Settings", async ({ page }) => {
  await expect(page.getByTestId("tab-tools")).toBeVisible();
  await page.getByTestId("tab-saved").click();
  await expect(page.getByTestId("saved-screen")).toBeVisible();
  await page.getByTestId("tab-recent").click();
  await expect(page.getByTestId("recent-screen")).toBeVisible();
  await page.getByTestId("tab-settings").click();
  await expect(page.getByTestId("settings-screen")).toBeVisible();
  await page.getByTestId("tab-tools").click();
  await expect(page.getByTestId("tools-screen")).toBeVisible();
});

test("every tool opens and returns with the back button", async ({ page }) => {
  for (const id of TOOLS) {
    await page.getByTestId(`tool-${id}`).click();
    await expect(page.getByTestId("tool-screen")).toHaveAttribute("data-tool", id);
    await expect(page.getByTestId("result-card")).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByTestId("tools-screen")).toBeVisible();
  }
});

test("concrete calculator computes, saves, appears in Saved, then deletes", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await expect(page.getByTestId("result-main")).toContainText("cu yd");
  const result = await page.getByTestId("result-main").innerText();
  expect(result).not.toMatch(/^—/);
  await page.getByTestId("save-btn").click();
  await page.getByTestId("tab-saved").click();
  await expect(page.getByTestId("saved-item")).toHaveCount(1);
  await expect(page.getByTestId("saved-item")).toContainText("Concrete");
  await page.getByTestId("delete-saved").click();
  await expect(page.getByTestId("saved-item")).toHaveCount(0);
  await expect(page.getByText("No saved jobs yet")).toBeVisible();
});

test("settings persist after reload", async ({ page }) => {
  await page.getByTestId("tab-settings").click();
  await page.getByTestId("setting-units").selectOption("metric");
  await page.getByTestId("setting-waste").fill("12");
  await page.getByTestId("setting-waste").dispatchEvent("change");
  await page.getByTestId("setting-price").fill("175");
  await page.getByTestId("setting-price").dispatchEvent("change");
  await page.reload();
  await page.getByTestId("tab-settings").click();
  await expect(page.getByTestId("setting-units")).toHaveValue("metric");
  await expect(page.getByTestId("setting-waste")).toHaveValue("12");
  await expect(page.getByTestId("setting-price")).toHaveValue("175");
});

test("invalid input shows an error state", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.locator('input[name="length"]').fill("");
  await expect(page.getByTestId("result-main")).toHaveText("—");
  await expect(page.locator("[data-result-error]")).toBeVisible();
});

test("Recent records one entry per settled result, not every keystroke", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await expect(page.getByTestId("result-main")).toContainText("cu yd");
  const len = page.locator('input[name="length"]');
  await len.fill("");
  await len.pressSequentially("24", { delay: 50 });
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByTestId("tab-recent").click();
  await expect(page.getByTestId("recent-screen")).toBeVisible();
  const items = page.getByTestId("recent-screen").locator("[data-open-tool], .list-item, li");
  const text = await page.getByTestId("recent-screen").innerText();
  expect((text.match(/Concrete/g) || []).length).toBe(1);
  expect(await items.count()).toBeGreaterThan(0);
});

test("opening a tool without editing does not add to Recent", async ({ page }) => {
  await page.getByTestId("tool-gravel").click();
  await expect(page.getByTestId("result-card")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByTestId("tab-recent").click();
  await expect(page.getByTestId("recent-screen")).not.toContainText("Gravel");
});

test("content scrolls clear of the tab bar and a banner", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.evaluate(() => {
    document.documentElement.style.setProperty("--ad-h", "60px");
    document.documentElement.classList.add("has-ad");
  });
  const scroller = page.getByTestId("tool-screen");
  await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
  const tabTop = await page.locator("#tabbar").evaluate((el) => el.getBoundingClientRect().top);
  await page.locator("details.how summary").click();
  await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
  const lastBottom = await page.locator("#calc").evaluate((el) => el.getBoundingClientRect().bottom);
  // last content must end at least a banner height above the tab bar
  expect(lastBottom).toBeLessThanOrEqual(tabTop - 60 + 1);
});

test("several pauses in one calculator visit still leave a single Recent entry", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  const len = page.locator('input[name="length"]');
  await len.fill("2");
  await page.waitForTimeout(3300);
  await len.fill("28");
  await page.waitForTimeout(3300);
  await len.fill("12");
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByTestId("tab-recent").click();
  const text = await page.getByTestId("recent-screen").innerText();
  expect((text.match(/Concrete/g) || []).length).toBe(1);
});

test("a second visit to the same calculator adds a second Recent entry", async ({ page }) => {
  for (const v of ["12", "30"]) {
    await page.getByTestId("tool-concrete").click();
    await page.locator('input[name="length"]').fill(v);
    await page.getByRole("button", { name: "Back" }).click();
  }
  await page.getByTestId("tab-recent").click();
  const text = await page.getByTestId("recent-screen").innerText();
  expect((text.match(/Concrete/g) || []).length).toBe(2);
});

test("re-tapping the active tab pops to its root", async ({ page }) => {
  await page.getByTestId("tool-stairs").click();
  await expect(page.getByTestId("tool-screen")).toBeVisible();
  await page.getByTestId("tab-tools").click();
  await expect(page.getByTestId("tools-screen")).toBeVisible();
});

test("Enter on a field closes the keyboard (blurs the input)", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  const len = page.locator('input[name="length"]');
  await len.focus();
  await len.fill("15");
  await len.press("Enter");
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("INPUT");
  await expect(page.getByTestId("result-main")).toContainText("cu yd");
});

test("tab bar hides while the keyboard shrinks the screen", async ({ page }) => {
  const vp = page.viewportSize()!;
  await page.getByTestId("tool-concrete").click();
  await page.locator('input[name="width"]').focus();
  await page.setViewportSize({ width: vp.width, height: Math.round(vp.height * 0.7) });
  await expect(page.locator("html")).toHaveClass(/kb-open/);
  await expect(page.locator("#tabbar")).toBeHidden();
  await page.locator('input[name="width"]').blur();
  await page.setViewportSize(vp);
  await expect(page.locator("html")).not.toHaveClass(/kb-open/);
  await expect(page.locator("#tabbar")).toBeVisible();
});

test("tapping Version 5 times shows ad diagnostics", async ({ page }) => {
  await page.getByTestId("tab-settings").click();
  await expect(page.getByTestId("ad-diag")).toBeHidden();
  for (let i = 0; i < 5; i++) await page.getByTestId("app-version").click();
  await expect(page.getByTestId("ad-diag")).toBeVisible();
  await expect(page.getByTestId("ad-diag")).toContainText("last status");
});

test("a calculator keeps entered values after switching tabs and coming back", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.getByRole("button", { name: "Footing" }).click();
  await page.locator('input[name="length"]').fill("33");
  await page.getByTestId("tab-settings").click();
  await page.getByTestId("tab-tools").click();
  await expect(page.getByTestId("tool-screen")).toBeVisible();
  await expect(page.locator('input[name="length"]')).toHaveValue("33");
  await expect(page.getByRole("button", { name: "Footing" })).toHaveClass(/on/);
  await page.getByTestId("tab-tools").click();
  await page.getByTestId("tool-concrete").click();
  await expect(page.locator('input[name="length"]')).toHaveValue("33");
});
