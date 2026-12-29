const CACHE = "jobsiteyard-v5";
const ASSETS = [
 "./",
 "./404.html",
 "./asphalt-calculator/",
 "./assets/app.js",
 "./assets/form-config.js",
 "./assets/apple-touch-icon.png",
 "./assets/favicon.png",
 "./assets/fonts/Inter-400-latin-ext.woff2",
 "./assets/fonts/Inter-400-latin.woff2",
 "./assets/fonts/Inter-500-latin-ext.woff2",
 "./assets/fonts/Inter-500-latin.woff2",
 "./assets/fonts/Inter-600-latin-ext.woff2",
 "./assets/fonts/Inter-600-latin.woff2",
 "./assets/fonts/Inter-700-latin-ext.woff2",
 "./assets/fonts/Inter-700-latin.woff2",
 "./assets/fonts/SpaceGrotesk-500-latin-ext.woff2",
 "./assets/fonts/SpaceGrotesk-500-latin.woff2",
 "./assets/fonts/SpaceGrotesk-600-latin-ext.woff2",
 "./assets/fonts/SpaceGrotesk-600-latin.woff2",
 "./assets/fonts/SpaceGrotesk-700-latin-ext.woff2",
 "./assets/fonts/SpaceGrotesk-700-latin.woff2",
 "./assets/fonts/fonts.css",
 "./assets/img/hero-jobsite.webp",
 "./assets/img/og-jobsiteyard.jpg",
 "./assets/img/tool-asphalt.webp",
 "./assets/img/tool-concrete.webp",
 "./assets/img/tool-dirt.webp",
 "./assets/img/tool-gravel.webp",
 "./assets/img/tool-lumber.webp",
 "./assets/img/tool-mulch.webp",
 "./assets/img/tool-roof.webp",
 "./assets/img/tool-software.webp",
 "./assets/img/tool-solar.webp",
 "./assets/img/tool-stairs.webp",
 "./assets/styles.css",
 "./board-foot-calculator/",
 "./concrete-calculator/",
 "./dirt-calculator/",
 "./gravel-calculator/",
 "./manifest.webmanifest",
 "./mulch-calculator/",
 "./privacy/",
 "./support/",
 "./roof-pitch-calculator/",
 "./solar-generator-picker/",
 "./stair-calculator/",
 "./trade-software-matcher/"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit || caches.match("./"));
      return hit || net;
    })
  );
});
