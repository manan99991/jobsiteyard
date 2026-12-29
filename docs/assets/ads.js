/* JobsiteYard native-app ads (Google AdMob). Runs only inside the iOS/Android app; the website never loads AdMob. */
(function () {
  "use strict";
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== "function" || !C.isNativePlatform()) return;
  var platform = C.getPlatform ? C.getPlatform() : "";
  if (platform !== "ios" && platform !== "android") return;

  // Release builds use the real ad units; debug builds (Capacitor.DEBUG) use Google's sample test units.
  var DEBUG = !!C.DEBUG;
  var UNITS = {
    android: { live: "ca-app-pub-2132194732587652/6185076764", test: "ca-app-pub-3940256099942544/9214589741" },
    ios: { live: "ca-app-pub-2132194732587652/4871995091", test: "ca-app-pub-3940256099942544/2435281174" }
  };
  var AD_ID = DEBUG ? UNITS[platform].test : UNITS[platform].live;

  var body = document.body;
  var isToolScreen = body && /(^|\s)tool(\s|$)/.test(body.className);
  var KEY_H = "jsy-ad-h", KEY_INIT = "jsy-ads-init", KEY_NPA = "jsy-ads-npa";
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  function pad(h) {
    h = Math.max(0, Math.round(h || 0));
    document.documentElement.style.setProperty("--ad-h", h + "px");
    document.documentElement.classList.toggle("has-ad", h > 0);
  }
  if (isToolScreen) pad(parseInt(ss(KEY_H) || "0", 10) || 0); else pad(0);

  function loadCore(cb) {
    if (window.capacitorExports && window.capacitorExports.registerPlugin) return cb(window.capacitorExports);
    var depth = parseInt(body.getAttribute("data-depth") || "0", 10) || 0;
    var s = document.createElement("script");
    s.src = new Array(depth + 1).join("../") + "assets/capacitor.js";
    s.onload = function () { cb(window.capacitorExports); };
    s.onerror = function () {};
    document.head.appendChild(s);
  }

  function run(core) {
    if (!core || !core.registerPlugin) return;
    var AdMob = core.registerPlugin("AdMob");
    window.JSYAdMob = AdMob;

    // Show the "Ad privacy choices" button (privacy page) when Google UMP says it is required.
    function wirePrivacyButton(info) {
      var btn = document.getElementById("ad-privacy-choices");
      if (!btn) return;
      if (info && info.privacyOptionsRequirementStatus === "REQUIRED") {
        btn.hidden = false;
        btn.addEventListener("click", function () { AdMob.showPrivacyOptionsForm().catch(function () {}); });
      }
    }

    function gatherConsent() {
      // 1) Google UMP consent (shows the form in the EEA/UK/where required).
      return AdMob.requestConsentInfo().then(function (info) {
        if (info.isConsentFormAvailable && info.status === "REQUIRED") {
          return AdMob.showConsentForm().catch(function () { return info; });
        }
        return info;
      }).catch(function () { return null; }).then(function (info) {
        wirePrivacyButton(info);
        // 2) iOS App Tracking Transparency, asked only after UMP.
        if (platform !== "ios") return { info: info, npa: false };
        return AdMob.trackingAuthorizationStatus().then(function (t) {
          if (t.status === "notDetermined") {
            return AdMob.requestTrackingAuthorization().then(function () { return AdMob.trackingAuthorizationStatus(); });
          }
          return t;
        }).then(function (t) {
          return { info: info, npa: t.status !== "authorized" };
        }).catch(function () { return { info: info, npa: true }; });
      });
    }

    function start(result) {
      if (result.info && result.info.canRequestAds === false) return null;
      ss(KEY_NPA, result.npa ? "1" : "0");
      // 3) Initialize the Mobile Ads SDK only after consent.
      return AdMob.initialize({ initializeForTesting: DEBUG }).then(function () { ss(KEY_INIT, "1"); return result; });
    }

    function showOrHide(result) {
      if (!result) return;
      if (!isToolScreen) { AdMob.removeBanner().catch(function () {}); pad(0); return; }
      AdMob.addListener("bannerAdSizeChanged", function (size) {
        var h = size && size.height ? size.height : 0;
        ss(KEY_H, String(h));
        pad(h);
      });
      AdMob.addListener("bannerAdFailedToLoad", function () { pad(0); });
      AdMob.showBanner({
        adId: AD_ID,
        adSize: "ADAPTIVE_BANNER",
        position: "BOTTOM_CENTER",
        margin: 0,
        isTesting: DEBUG,
        npa: !!result.npa
      }).catch(function () { pad(0); });
    }

    var already = ss(KEY_INIT) === "1";
    var p = already
      ? AdMob.requestConsentInfo().then(function (info) { wirePrivacyButton(info); if (info && info.canRequestAds === false) return null; return { info: info, npa: ss(KEY_NPA) === "1" }; })
          .catch(function () { return { info: null, npa: ss(KEY_NPA) === "1" }; })
      : gatherConsent().then(start);
    p.then(showOrHide).catch(function () { pad(0); });
  }

  loadCore(run);
})();
