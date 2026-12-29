import { spawn } from "node:child_process";
import fs from "node:fs";
// usage: node shoot.mjs jobs.json   jobs: [{url,out,width,height,dpr,mobile,js,wait,fullPage}]
const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const port = 9333 + Math.floor(Math.random()*500);
const dir = "/tmp/aso-cdp-" + port;
const ch = spawn("google-chrome", ["--headless=new","--no-sandbox","--disable-gpu","--hide-scrollbars","--no-first-run","--user-data-dir="+dir,"--remote-debugging-port="+port,"--remote-debugging-address=127.0.0.1","about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let ver;
for (let i=0;i<60;i++){ try { ver = await (await fetch("http://127.0.0.1:"+port+"/json/version")).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const evts = [];
ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id && pend.has(j.id)) { pend.get(j.id)(j); pend.delete(j.id); } else evts.push(j); };
const send = (method, params={}, sessionId) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
try {
for (const j of jobs) {
  const t = await send("Target.createTarget", { url: "about:blank" });
  const s = (await send("Target.attachToTarget", { targetId: t.result.targetId, flatten: true })).result.sessionId;
  await send("Page.enable", {}, s); await send("Runtime.enable", {}, s);
  await send("Emulation.setDeviceMetricsOverride", { width: j.width, height: j.height, deviceScaleFactor: j.dpr || 1, mobile: !!j.mobile }, s);
  if (j.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true }, s);
  await send("Page.navigate", { url: j.url }, s);
  for (let k=0;k<80;k++){ const r = await send("Runtime.evaluate", { expression: "document.readyState==='complete' && (!document.fonts || document.fonts.status==='loaded')", returnByValue: true }, s); if (r.result?.result?.value) break; await sleep(150); }
  await sleep(j.wait ?? 800);
  if (j.js) { const r = await send("Runtime.evaluate", { expression: "(async()=>{"+j.js+"})()", awaitPromise: true, returnByValue: true }, s); if (r.result?.exceptionDetails) console.log("JS ERR", j.out, JSON.stringify(r.result.exceptionDetails).slice(0,300)); await sleep(j.wait2 ?? 600); }
  const params = { format: "png" };
  if (j.fullPage) { const m = await send("Page.getLayoutMetrics", {}, s); const h = Math.ceil(m.result.cssContentSize.height); params.captureBeyondViewport = true; params.clip = { x:0, y:0, width:j.width, height: Math.min(h, j.maxHeight||8000), scale:1 }; }
  const shot = await send("Page.captureScreenshot", params, s);
  if (!shot.result) { console.log("FAIL", j.out, JSON.stringify(shot).slice(0,300)); continue; }
  fs.writeFileSync(j.out, Buffer.from(shot.result.data, "base64"));
  console.log("ok", j.out);
  await send("Target.closeTarget", { targetId: t.result.targetId });
}
} finally { ws.close(); ch.kill("SIGKILL"); setTimeout(()=>{ try{fs.rmSync(dir,{recursive:true,force:true})}catch{} process.exit(0); }, 300); }
