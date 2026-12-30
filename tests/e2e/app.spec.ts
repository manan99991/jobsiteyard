import { expect, test, type Page } from "./fixtures";

const TOOLS = ["concrete", "gravel", "asphalt", "dirt", "mulch", "stairs", "roof", "boardfoot", "solar", "software"] as const;
const LIVE = ["solar", "software"];

test.beforeEach(async ({ page }) => {
  await page.goto("/#/tools");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/#/tools");
  await expect(page.getByTestId("tools-screen")).toBeVisible();
});

async function back(page: Page) {
  await page.getByRole("button", { name: "Back" }).first().click();
}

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

test("every tool opens, shows a result and returns with the back button", async ({ page }) => {
  for (const id of TOOLS) {
    await page.getByTestId(`tool-${id}`).click();
    await expect(page.getByTestId("tool-screen")).toHaveAttribute("data-tool", id);
    if (!LIVE.includes(id)) {
      await expect(page.getByTestId("calc-btn")).toBeEnabled();
      await page.getByTestId("calc-btn").click();
    }
    await expect(page.getByTestId("result-card")).toBeVisible();
    await expect(page.getByTestId("result-main")).not.toHaveText(/^—/);
    await back(page);
    await expect(page.getByTestId("tools-screen")).toBeVisible();
  }
});

test("home search and category chips filter the calculators", async ({ page }) => {
  await page.locator("[data-search]").fill("roof");
  await expect(page.getByTestId("tool-roof")).toBeVisible();
  await expect(page.getByTestId("tool-concrete")).toBeHidden();
  await page.locator("[data-search]").fill("");
  await page.locator('[data-cats] [data-cat="Planning"]').click();
  await expect(page.getByTestId("tool-solar")).toBeVisible();
  await expect(page.getByTestId("tool-gravel")).toBeHidden();
});

test("favorites can be toggled from a card", async ({ page }) => {
  await expect(page.getByTestId("fav-mulch")).toHaveCount(0);
  await page.locator('[data-fav-toggle="mulch"]').click();
  await expect(page.getByTestId("fav-mulch")).toBeVisible();
});

test("concrete computes result-first, saves, appears in Saved, then deletes", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await expect(page.getByTestId("calc-btn")).toContainText("yd³");
  await page.getByTestId("calc-btn").click();
  await expect(page.getByTestId("result-main")).toContainText("2.72");
  await expect(page.getByTestId("result-main")).toContainText("yd³");
  await expect(page.getByTestId("quote-cta")).toBeVisible();
  await page.getByTestId("save-btn").click();
  await page.getByTestId("tab-saved").click();
  await expect(page.getByTestId("saved-item")).toHaveCount(1);
  await expect(page.getByTestId("saved-item")).toContainText("Concrete");
  await page.getByTestId("saved-more").click();
  await page.getByTestId("delete-saved").click();
  await expect(page.getByTestId("saved-item")).toHaveCount(0);
  await expect(page.getByText("No saved jobs yet")).toBeVisible();
});

test("a saved job reopens with its values and result", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.locator('input[name="length"]').fill("30");
  await page.locator('input[name="length"]').press("Enter");
  await page.getByTestId("calc-btn").click();
  await page.getByTestId("save-btn").click();
  await page.getByTestId("tab-saved").click();
  await page.locator("[data-open-saved]").first().click();
  await expect(page.getByTestId("result-main")).toContainText("4.07");
  await page.getByTestId("edit-inputs").click();
  await expect(page.locator('input[name="length"]')).toHaveValue("30");
});

test("feet, inches and fractions are accepted in length fields", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.locator('input[name="length"]').fill("10' 6 1/2\"");
  await expect(page.getByTestId("calc-btn")).toContainText("1.43");
  await page.locator('input[name="length"]').fill("");
  await page.locator('input[name="length"]').focus();
  await expect(page.getByTestId("frac-bar")).toBeVisible();
  await page.locator('input[name="length"]').pressSequentially("10");
  await page.getByTestId("frac-bar").getByRole("button", { name: "feet" }).click();
  await page.locator('input[name="length"]').pressSequentially("6");
  await page.getByTestId("frac-bar").getByRole("button", { name: "½ inch" }).click();
  await expect(page.locator('input[name="length"]')).toHaveValue("10′ 6½");
  await expect(page.getByTestId("calc-btn")).toContainText("1.43");
});

test("settings persist after reload", async ({ page }) => {
  await page.getByTestId("tab-settings").click();
  await page.locator('[data-testid="setting-units"] [data-val="metric"]').click();
  await page.getByTestId("setting-waste").fill("12");
  await page.getByTestId("setting-waste").dispatchEvent("change");
  await page.getByTestId("setting-price").fill("175");
  await page.getByTestId("setting-price").dispatchEvent("change");
  await page.reload();
  await page.getByTestId("tab-settings").click();
  await expect(page.locator('[data-testid="setting-units"] [data-val="metric"]')).toHaveClass(/on/);
  await expect(page.getByTestId("setting-waste")).toHaveValue("12");
  await expect(page.getByTestId("setting-price")).toHaveValue("175");
});

test("appearance can be forced to dark", async ({ page }) => {
  await page.getByTestId("tab-settings").click();
  await page.locator('[data-testid="setting-appearance"] [data-val="dark"]').click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.locator('[data-testid="setting-appearance"] [data-val="light"]').click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("invalid input shows an error state and disables the result button", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.locator('input[name="length"]').fill("");
  await expect(page.getByTestId("result-main")).toHaveText("—");
  await expect(page.locator('[data-field="length"]')).toHaveClass(/invalid/);
  await expect(page.getByTestId("calc-btn")).toBeDisabled();
  await expect(page.getByTestId("calc-btn")).toContainText("Enter length");
});

test("Recent records one entry per settled result, not every keystroke", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  const len = page.locator('input[name="length"]');
  await len.fill("");
  await len.pressSequentially("24", { delay: 50 });
  await back(page);
  await page.getByTestId("tab-recent").click();
  await expect(page.getByTestId("recent-screen")).toBeVisible();
  const text = await page.getByTestId("recent-screen").innerText();
  expect((text.match(/Concrete/g) || []).length).toBe(1);
});

test("opening a tool without editing does not add to Recent", async ({ page }) => {
  await page.getByTestId("tool-gravel").click();
  await expect(page.getByTestId("tool-screen")).toBeVisible();
  await back(page);
  await page.getByTestId("tab-recent").click();
  await expect(page.getByTestId("recent-screen")).not.toContainText("Gravel");
});

test("the ad strip takes no space until a banner has loaded, and content clears it", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.getByTestId("calc-btn").click();
  expect(await page.locator(".ad-strip").evaluate((el) => el.getBoundingClientRect().height)).toBe(0);
  await page.evaluate(() => {
    document.documentElement.style.setProperty("--ad-h", "60px");
    document.documentElement.classList.add("has-ad");
  });
  expect(Math.round(await page.locator(".ad-strip").evaluate((el) => el.getBoundingClientRect().height))).toBe(60);
  const scroller = page.getByTestId("tool-screen");
  await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
  const tabTop = await page.locator("#tabbar").evaluate((el) => el.getBoundingClientRect().top);
  const lastBottom = await page.locator("#calc").evaluate((el) => el.getBoundingClientRect().bottom);
  expect(lastBottom).toBeLessThanOrEqual(tabTop - 60 + 1);
  // never on non-calculator screens
  await page.getByTestId("tab-settings").click();
  expect(await page.locator(".ad-strip").evaluate((el) => el.getBoundingClientRect().height)).toBe(0);
});

test("several pauses in one calculator visit still leave a single Recent entry", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  const len = page.locator('input[name="length"]');
  await len.fill("2");
  await page.waitForTimeout(3300);
  await len.fill("28");
  await page.waitForTimeout(3300);
  await len.fill("12");
  await back(page);
  await page.getByTestId("tab-recent").click();
  const text = await page.getByTestId("recent-screen").innerText();
  expect((text.match(/Concrete/g) || []).length).toBe(1);
});

test("a second visit to the same calculator adds a second Recent entry", async ({ page }) => {
  for (const v of ["12", "30"]) {
    await page.getByTestId("tool-concrete").click();
    await page.locator('input[name="length"]').fill(v);
    await back(page);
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
  await expect(page.getByTestId("calc-btn")).toContainText("yd³");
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

async function fillQuote(page: Page) {
  await page.getByTestId("tool-concrete").click();
  await page.getByTestId("calc-btn").click();
  await page.getByTestId("quote-cta").click();
  await expect(page.getByTestId("quote-step1")).toBeVisible();
  await expect(page.locator("#tabbar")).toHaveCount(0);
  await expect(page.getByTestId("quote-continue")).toBeDisabled();
  await page.locator('[data-q-chips="jobType"] button').first().click();
  await page.locator('[data-q="zip"]').fill("71111");
  await page.locator('[data-q-chips="timing"] button').nth(1).click();
  await page.getByTestId("quote-continue").click();
  await expect(page.getByTestId("quote-step2")).toBeVisible();
  await page.locator('[data-q="name"]').fill("TEST Lead");
  await page.locator('[data-q="phone"]').fill("(318) 555-0142");
  await page.locator('[data-q="email"]').fill("test-lead@example.com");
  await expect(page.getByTestId("quote-send")).toBeDisabled();
  await page.locator('[data-testid="consent-agree"] + .box').click();
  await expect(page.getByTestId("quote-send")).toBeDisabled();
  await page.locator('[data-testid="consent-share"] + .box').click();
  await expect(page.getByTestId("quote-send")).toBeEnabled();
}

test("get-quotes flow sends a lead with consent details", async ({ page }) => {
  let body: Record<string, string> = {};
  await page.route("https://api.web3forms.com/**", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    body = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ success: true, message: "ok" }) });
  });
  await page.route("https://formsubmit.co/**", async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    body = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ success: "true", message: "ok" }) });
  });
  await fillQuote(page);
  await page.getByTestId("quote-send").click();
  await expect(page.getByTestId("quote-done")).toHaveAttribute("data-status", "sent");
  await expect(page.getByText("Request sent")).toBeVisible();
  expect(body._subject).toBe("TEST New JobsiteYard lead: Concrete 71111");
  expect(body._captcha).toBe("false");
  expect(body._template).toBe("table");
  expect(body.consent_terms_18plus).toBe("yes");
  expect(body.consent_share_with_contractors).toBe("yes");
  expect(body.terms_version).toBe("2026-12-29");
  expect(body.consent_timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  await page.getByTestId("quote-back-calc").click();
  await expect(page.getByTestId("tool-screen")).toBeVisible();
});

test("a lead that cannot be sent is kept and reported honestly", async ({ page }) => {
  await page.route("https://api.web3forms.com/**", (route) => route.abort());
  await page.route("https://formsubmit.co/**", (route) => route.abort());
  await fillQuote(page);
  await page.getByTestId("quote-send").click();
  await expect(page.getByTestId("quote-done")).toBeVisible();
  await expect(page.getByText("Saved — not sent yet")).toBeVisible();
  await page.getByRole("button", { name: "View my requests" }).click();
  await expect(page.getByTestId("leads-screen")).toContainText("Not sent yet");
});

test("quote form requires a valid email and a 10-digit phone", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  await page.getByTestId("calc-btn").click();
  await page.getByTestId("quote-cta").click();
  await page.locator('[data-q-chips="jobType"] button').first().click();
  await page.locator('[data-q="zip"]').fill("71111");
  await page.locator('[data-q-chips="timing"] button').nth(1).click();
  await page.getByTestId("quote-continue").click();
  await expect(page.getByTestId("quote-step2")).toBeVisible();
  await expect(page.getByText("Email (optional)")).toHaveCount(0);
  await page.locator('[data-q="name"]').fill("TEST Lead");
  await page.locator('[data-q="phone"]').fill("318555");
  await page.locator('[data-q="email"]').fill("not-an-email");
  await page.locator('[data-testid="consent-agree"] + .box').click();
  await page.locator('[data-testid="consent-share"] + .box').click();
  await expect(page.getByTestId("quote-send")).toBeDisabled();
  await page.locator('[data-q="phone"]').fill("3185550142");
  await expect(page.locator('[data-q="phone"]')).toHaveValue("(318) 555-0142");
  await expect(page.getByTestId("quote-send")).toBeDisabled();
  await page.locator('[data-q="email"]').fill("test-lead@example.com");
  await expect(page.getByTestId("quote-send")).toBeEnabled();
});

test("lead failover uses FormSubmit when the primary form service fails", async ({ page }) => {
  let primary = 0;
  let secondary = 0;
  await page.evaluate(() => {
    (window as unknown as { __JY_FORMS__: { web3Key: string } }).__JY_FORMS__ = { web3Key: "test-public-key" };
  });
  await page.route("https://api.web3forms.com/**", async (route) => {
    primary += 1;
    await route.fulfill({ status: 521, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ success: false }) });
  });
  await page.route("https://formsubmit.co/**", async (route) => {
    secondary += 1;
    await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ success: "true" }) });
  });
  await fillQuote(page);
  await page.getByTestId("quote-send").click();
  await expect(page.getByTestId("quote-done")).toHaveAttribute("data-status", "sent");
  expect(primary).toBeGreaterThan(0);
  expect(secondary).toBeGreaterThan(0);
});

test("shown support email addresses are mailto links", async ({ page }) => {
  await page.getByTestId("tab-settings").click();
  const settingsMail = page.getByTestId("settings-email");
  await expect(settingsMail).toHaveAttribute("href", "mailto:support@jobsiteyard.com");
  await page.getByRole("button", { name: "Privacy policy" }).click();
  const privacyLinks = page.locator('.legal a[href="mailto:support@jobsiteyard.com"]');
  await expect(privacyLinks.first()).toBeVisible();
  expect(await privacyLinks.count()).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Back" }).first().click();
  await page.getByRole("button", { name: "Terms of use" }).click();
  const termsLinks = page.locator('.legal a[href="mailto:support@jobsiteyard.com"]');
  expect(await termsLinks.count()).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Back" }).first().click();
  await page.getByTestId("open-leads").click();
  await expect(page.getByTestId("leads-screen").locator('a[href="mailto:support@jobsiteyard.com"]')).toBeVisible();
});

test("confirmation fallback email is a mailto link", async ({ page }) => {
  await page.route("https://formsubmit.co/**", (route) => route.abort());
  await page.route("https://api.web3forms.com/**", (route) => route.abort());
  await fillQuote(page);
  await page.getByTestId("quote-send").click();
  await expect(page.getByTestId("quote-done")).toBeVisible();
  const link = page.getByTestId("quote-done").locator('a[href^="mailto:support@jobsiteyard.com"]');
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  expect(href || "").toContain("subject=");
  expect(href || "").not.toContain("${");
});

test("haptics toggle shows orange when on and gray when off", async ({ page }) => {
  await page.getByTestId("tab-settings").click();
  const toggle = page.getByTestId("setting-haptics");
  await expect(toggle).toBeChecked();
  await expect(toggle).toHaveCSS("background-color", "rgb(255, 107, 26)");
  await toggle.click();
  await page.waitForTimeout(300);
  await expect(toggle).not.toBeChecked();
  const off = await toggle.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(off).not.toBe("rgb(255, 107, 26)");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  const offDark = await toggle.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(offDark).not.toBe("rgb(255, 107, 26)");
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(toggle).toHaveCSS("background-color", "rgb(255, 107, 26)");
});

test("settings has one contact support row", async ({ page }) => {
  await page.getByTestId("tab-settings").click();
  await expect(page.getByText("Contact support")).toHaveCount(1);
  await expect(page.getByTestId("settings-screen").getByText("Email", { exact: true })).toHaveCount(0);
  const row = page.getByTestId("settings-email");
  await expect(row).toHaveAttribute("href", "mailto:support@jobsiteyard.com");
  await expect(row).toContainText("Contact support");
  await expect(row).toContainText("support@jobsiteyard.com");
});

test("completed calculations are counted once per visit for the review prompt", async ({ page }) => {
  const state = async () => JSON.parse((await page.evaluate(() => localStorage.getItem("jsy.review.v1"))) || "null");
  // opening without editing does not count
  await page.getByTestId("tool-gravel").click();
  await back(page);
  expect(await state()).toBeNull();
  // several pauses in one visit count once
  await page.getByTestId("tool-concrete").click();
  const len = page.locator('input[name="length"]');
  await len.fill("12");
  await page.waitForTimeout(3300);
  await len.fill("18");
  await back(page);
  expect((await state()).completed).toBe(1);
  for (const [tool, v] of [["gravel", "30"], ["mulch", "25"], ["asphalt", "40"]] as const) {
    await page.getByTestId(`tool-${tool}`).click();
    await page.locator('input[name="length"]').fill(v);
    await back(page);
  }
  const s = await state();
  expect(s.completed).toBe(3);
  // web preview never asks, and never shows a "do you like" question
  expect(s.requestedAt).toBeNull();
  await expect(page.getByText(/do you like|enjoying/i)).toHaveCount(0);
});

test("each calculator has a Send feedback link to support", async ({ page }) => {
  await page.getByTestId("tool-concrete").click();
  const link = page.getByTestId("result-feedback");
  await expect(link).toHaveText("Send feedback");
  expect(await link.getAttribute("href")).toMatch(/^mailto:support@jobsiteyard\.com\?subject=/);
  await back(page);
  await page.getByTestId("tab-settings").click();
  await expect(page.getByTestId("settings-email")).toBeVisible();
});
