// Store screenshots for JobsiteYard 1.1.2+ (tabbed native app).
// 1) renders the real app (vite preview of app-dist) with Playwright at phone and tablet sizes,
// 2) composes ASO slides (caption + device frame) and renders them at the exact store sizes.
// usage: npm run build:app && npx vite preview --port 4173 &  then  node store-assets/source/make-shots-112.mjs <outDir>
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.argv[2] || "store-assets/screenshots-112");
const RAW = path.join(OUT, "raw");
fs.mkdirSync(RAW, { recursive: true });
const BASE = process.env.APP_URL || "http://127.0.0.1:4173/";
const FONTS = "file://" + path.resolve("www/assets/fonts/fonts.css");

const SHOTS = [
  { id: "01-tools", eb: "10 Jobsite Tools", h1: "Every jobsite calculator in <em>one app</em>", p: "Concrete, gravel, stairs, roof pitch, lumber and more. Works offline." },
  { id: "02-concrete", eb: "Concrete Calculator", h1: "Concrete yards & bags in <em>seconds</em>", p: "Slabs, footings, columns and steps, plus ready-mix cost." },
  { id: "03-stairs", eb: "Stair Stringer", h1: "Stair stringers, <em>solved</em>", p: "Risers, treads, total run, stringer length and angle." },
  { id: "04-roof", eb: "Roof Pitch", h1: "Roof pitch & rafters <em>made easy</em>", p: "Pitch, angle, rafter length and roof area." },
  { id: "05-gravel", eb: "Gravel Calculator", h1: "Gravel tons & yards <em>instantly</em>", p: "Driveways, pads and paths, with compaction built in." },
  { id: "06-saved", eb: "Saved Jobs", h1: "Save every job, <em>find it fast</em>", p: "Name, reopen and share your calculations." },
  { id: "07-recent", eb: "Recent", h1: "Your recent math, <em>always there</em>", p: "Pick up where you left off. No retyping." },
  { id: "08-settings", eb: "Settings", h1: "Set it up <em>your way</em>", p: "Imperial or metric, default waste and ready-mix price." },
];

const DEVICES = {
  iphone: { W: 1290, H: 2796, fs: 1, dev: 0.8, css: 390, dpr: 3, tablet: false, android: false, safeB: 34 },
  ipad: { W: 2064, H: 2752, fs: 1.07, dev: 0.8, css: 820, dpr: 2, tablet: true, android: false, safeB: 20 },
  android: { W: 1080, H: 1920, fs: 0.76, dev: 0.66, css: 390, dpr: 3, tablet: false, android: true, safeB: 16 },
  androidtab: { W: 1536, H: 2048, fs: 0.77, dev: 0.76, css: 820, dpr: 2, tablet: true, android: true, safeB: 16 },
};

async function fill(page, name, v) {
  const el = page.locator('input[name="' + name + '"]');
  await el.fill(String(v));
  await el.dispatchEvent("input");
}

async function scenario(page, id) {
  const go = async (h) => {
    await page.goto(BASE + h);
    await page.reload();
    await page.waitForTimeout(300);
  };
  if (id === "01-tools") return go("#/tools");
  if (id === "02-concrete") {
    await go("#/tools/concrete");
    await fill(page, "length", 24); await fill(page, "width", 12); await fill(page, "depth", 4); await fill(page, "waste", 10);
    await page.waitForTimeout(200);
    return page.evaluate(() => document.querySelector("[data-testid=result-card]").scrollIntoView({ block: "center" }));
  }
  if (id === "03-stairs") {
    await go("#/tools/stairs");
    await fill(page, "rise", 108); await fill(page, "riser", 7.5); await fill(page, "tread", 10.5);
    return;
  }
  if (id === "04-roof") { await go("#/tools/roof"); await fill(page, "rise", 96); await fill(page, "run", 144); return; }
  if (id === "05-gravel") { await go("#/tools/gravel"); await fill(page, "length", 60); await fill(page, "width", 10); await fill(page, "depth", 4); return; }
  if (id === "06-saved") return go("#/saved");
  if (id === "07-recent") return go("#/recent");
  if (id === "08-settings") return go("#/settings");
}

async function seed(page) {
  // Build realistic Saved / Recent through the real UI.
  await page.goto(BASE + "#/tools");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const jobs = [
    ["concrete", { length: 24, width: 12, depth: 4 }],
    ["gravel", { length: 60, width: 10, depth: 4 }],
    ["stairs", { rise: 108, riser: 7.5, tread: 10.5 }],
    ["roof", { rise: 96, run: 144 }],
    ["mulch", { length: 30, width: 6 }],
  ];
  for (const [tool, vals] of jobs) {
    await page.goto(BASE + "#/tools/" + tool);
    await page.reload();
    await page.waitForTimeout(300);
    for (const [k, v] of Object.entries(vals)) await fill(page, k, v);
    await page.locator("[data-testid=save-btn]").click();
    await page.waitForTimeout(3300);
  }
  await page.waitForTimeout(400);
}

const browser = await chromium.launch();
async function captureRaw(name, d, cssH) {
  const ctx = await browser.newContext({ viewport: { width: d.css, height: cssH }, deviceScaleFactor: d.dpr, isMobile: true, hasTouch: true });
  await ctx.addInitScript((sb) => {
    const add = () => { const st = document.createElement("style"); st.textContent = ":root{--safe-bottom:" + sb + "px !important;--safe-top:0px !important}"; document.head.appendChild(st); };
    if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
  }, d.safeB);
  const page = await ctx.newPage();
  await seed(page);
  for (const sh of SHOTS) {
    await scenario(page, sh.id);
    await page.waitForTimeout(350);
    await page.evaluate(() => document.getElementById("toast")?.remove());
    await page.screenshot({ path: path.join(RAW, name + "-" + sh.id + ".png") });
  }
  await ctx.close();
}

const statusSvg = '<svg viewBox="0 0 68 14" height="100%" fill="#fff"><rect x="0" y="9" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="7" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="13" rx="1"/><path d="M30 4.5a10 10 0 0 1 13 0l-1.6 1.7a7.6 7.6 0 0 0-9.8 0zM32.6 7.4a6.3 6.3 0 0 1 7.8 0l-1.6 1.7a4 4 0 0 0-4.6 0zM35.2 10.3a2.6 2.6 0 0 1 2.6 0L36.5 12z"/><rect x="47" y="1.5" width="18" height="10" rx="2.6" fill="none" stroke="#fff" stroke-width="1.2" opacity=".6"/><rect x="49" y="3.5" width="13" height="6" rx="1.2"/><rect x="66" y="5" width="1.6" height="3.5" rx=".8" opacity=".6"/></svg>';

function slide(d, sh, name) {
  const { W, H, fs, tablet } = d;
  const k = fs;
  const devW = W * d.dev;
  const pad = devW * (tablet ? 0.02 : 0.025);
  const scrW = devW - 2 * pad;
  const unit = scrW / d.css; // CSS px of the app -> slide px
  const sbH = (tablet ? 24 : 44) * unit;
  const raw = name ? "file://" + path.join(RAW, name + "-" + sh.id + ".png") : "";
  const island = tablet ? "" : d.android ? '<div class="cam"></div>' : '<div class="isl"></div>';
  const home = '<div class="home"></div>';
  return '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="' + FONTS + '"><style>' +
    "*{box-sizing:border-box;margin:0;padding:0}" +
    "html,body{width:" + W + "px;height:" + H + "px;overflow:hidden;background:#090E1A}" +
    "body{position:relative;font-family:Inter,system-ui,sans-serif;color:#fff;background:radial-gradient(120% 55% at 50% -8%, rgba(245,158,11,.26), rgba(245,158,11,0) 60%), radial-gradient(90% 40% at 50% 100%, rgba(30,41,59,.9), rgba(9,14,26,0) 70%), linear-gradient(180deg,#0B1120 0%,#090E1A 100%)}" +
    ".grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:" + W * 0.06 + "px " + W * 0.06 + "px;-webkit-mask-image:linear-gradient(180deg,#000 0%,rgba(0,0,0,.5) 35%,transparent 60%)}" +
    ".copy{position:relative;text-align:center;padding:" + 129 * k + "px " + W * 0.07 + "px 0}" +
    ".eb{display:inline-flex;align-items:center;gap:" + 15.5 * k + "px;font:600 " + 37.4 * k + "px/1 Inter;letter-spacing:.16em;text-transform:uppercase;color:#FBBF24}" +
    ".eb:before,.eb:after{content:'';width:" + 38.7 * k + "px;height:" + 4.1 * k + "px;border-radius:9px;background:#F59E0B}" +
    "h1{margin-top:" + 31 * k + "px;font:700 " + 108 * k + "px/1.04 'Space Grotesk',sans-serif;letter-spacing:-.025em;text-wrap:balance}" +
    "h1 em{font-style:normal;color:#F59E0B}" +
    "p{margin:" + 28 * k + "px auto 0;max-width:" + W * 0.8 + "px;font:500 " + 47.7 * k + "px/1.38 Inter;color:#CBD5E1;text-wrap:balance}" +
    ".dev{position:relative;margin:" + 84 * k + "px auto 0;width:" + devW + "px;padding:" + pad + "px;border-radius:" + devW * (tablet ? 0.052 : 0.1375) + "px;background:linear-gradient(145deg,#2A3346,#121826 40%,#0d121d);box-shadow:0 0 0 " + devW * 0.003 + "px #3B475E inset,0 " + devW * 0.05 + "px " + devW * 0.125 + "px rgba(0,0,0,.6)}" +
    ".scr{position:relative;border-radius:" + (devW * (tablet ? 0.052 : 0.1375) - pad) + "px;overflow:hidden;background:#090E1A}" +
    ".sb{height:" + sbH + "px;background:#090E1A;display:flex;align-items:center;justify-content:space-between;padding:0 " + 30 * unit + "px;font:600 " + (tablet ? 11 : 16) * unit + "px Inter;color:#fff;position:relative}" +
    ".sb .ic{height:" + (tablet ? 8.5 : 12) * unit + "px;display:flex}" +
    ".isl{position:absolute;left:50%;top:" + 11 * unit + "px;transform:translateX(-50%);width:" + 120 * unit + "px;height:" + 34 * unit + "px;border-radius:" + 20 * unit + "px;background:#000}" +
    ".cam{position:absolute;left:50%;top:" + 12 * unit + "px;transform:translateX(-50%);width:" + 22 * unit + "px;height:" + 22 * unit + "px;border-radius:50%;background:#000;box-shadow:0 0 0 " + 2 * unit + "px #111}" +
    ".scr img{display:block;width:100%}" +
    ".home{position:absolute;left:50%;bottom:" + (d.android ? 6 : 8) * unit + "px;transform:translateX(-50%);width:" + (d.android ? 0.28 : 0.35) * scrW + "px;height:" + (d.android ? 4 : 5) * unit + "px;border-radius:9px;background:rgba(255,255,255,.85)}" +
    '</style></head><body><div class="grid"></div><div class="copy"><div class="eb">' + sh.eb + "</div><h1>" + sh.h1 + "</h1><p>" + sh.p + "</p></div>" +
    '<div class="dev"><div class="scr"><div class="sb"><span>9:41</span>' + island + '<span class="ic">' + statusSvg + '</span></div>' + (raw ? '<img src="' + raw + '">' : '') + '' + home + '</div></div></body></html>';
}

const HTML = path.join(OUT, "html");
fs.mkdirSync(HTML, { recursive: true });
for (const [name, d] of Object.entries(DEVICES)) {
  const page = await browser.newPage({ viewport: { width: d.W, height: d.H }, deviceScaleFactor: 1 });
  // measure where the app screen starts, then size the app viewport so the whole device fits with a small bottom margin
  const probe = path.join(HTML, "probe-" + name + ".html");
  fs.writeFileSync(probe, slide(d, SHOTS[0], ""));
  await page.goto("file://" + probe);
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => { const sb = document.querySelector(".sb").getBoundingClientRect(); const dev = document.querySelector(".dev"); const pad = parseFloat(getComputedStyle(dev).paddingTop); return { top: sb.bottom, pad, w: sb.width }; });
  fs.unlinkSync(probe);
  const unitM = m.w / d.css;
  const margin = d.H * 0.035;
  const cssH = Math.floor((d.H - margin - m.pad - m.top) / unitM);
  await captureRaw(name, d, cssH);
  for (const sh of SHOTS) {
    const f = path.join(HTML, sh.id + "-" + name + ".html");
    fs.writeFileSync(f, slide(d, sh, name));
    await page.goto("file://" + f);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(OUT, sh.id + "-" + name + "-" + d.W + "x" + d.H + ".png") });
  }
  await page.close();
}
await browser.close();
console.log("done", OUT);
