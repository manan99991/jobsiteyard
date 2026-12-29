/* JobsiteYard calculators — 100% client-side, works offline. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function num(id, d) { var el = document.getElementById(id); if (!el) return d || 0; var v = parseFloat(el.value); return isFinite(v) && v >= 0 ? v : 0; }
  function fmt(n, dp) { if (!isFinite(n)) n = 0; return n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }); }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function set(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
  var CUFT_PER_YD = 27;

  /* ---------- formulas (pure) ---------- */
  var F = {
    concrete: function (o) {
      // returns cubic feet
      var cf = 0;
      if (o.shape === "column") {
        var r = (o.dia / 12) / 2; cf = Math.PI * r * r * o.height * Math.max(1, o.qty);
      } else if (o.shape === "stairs") {
        var n = Math.max(1, Math.round(o.steps));
        // stepped solid: each step adds a riser-high layer over the remaining treads
        cf = o.width * (o.tread / 12) * (o.riser / 12) * n * (n + 1) / 2;
        if (o.platform > 0) cf += o.width * (o.platform / 12) * (n * o.riser / 12);
      } else {
        cf = o.length * o.width * (o.depth / 12);
      }
      cf *= 1 + (o.waste || 0) / 100;
      var cy = cf / CUFT_PER_YD;
      return { cf: cf, cy: cy, bags80: Math.ceil(cf / 0.60 - 1e-9), bags60: Math.ceil(cf / 0.45 - 1e-9), cost: cy * (o.price || 0) };
    },
    gravel: function (o) {
      var cy = o.length * o.width * (o.depth / 12) / CUFT_PER_YD;
      var order = cy * (1 + (o.compact || 0) / 100);
      return { cy: cy, order: order, tons: order * o.density, cost: order * o.density * (o.price || 0) };
    },
    asphalt: function (o) {
      var area = o.length * o.width;
      var tons = area * (o.depth / 12) * o.density / 2000;
      tons *= 1 + (o.waste || 0) / 100;
      return { area: area, tons: tons, low: area * o.low, high: area * o.high };
    },
    roof: function (o) {
      var run = o.run || 0, rise = o.rise || 0;
      var ratio = run > 0 ? rise / run : 0;
      var pitch = ratio * 12;
      var angle = Math.atan(ratio) * 180 / Math.PI;
      var common = Math.sqrt(run * run + rise * rise);
      var mult = Math.sqrt(1 + ratio * ratio);
      var over = o.overhang || 0;
      var rafter = Math.sqrt(Math.pow(run + over, 2) + Math.pow(rise + over * ratio, 2));
      return { pitch: pitch, angle: angle, common: common, rafter: rafter, mult: mult, roofArea: (o.footprint || 0) * mult };
    },
    mulch: function (o) {
      var cf = o.length * o.width * (o.depth / 12);
      cf *= 1 + (o.waste || 0) / 100;
      return { cf: cf, cy: cf / CUFT_PER_YD, bags2: Math.ceil(cf / 2 - 1e-9), bags3: Math.ceil(cf / 3 - 1e-9) };
    },
    boardfoot: function (o) {
      var bf = o.thick * o.width * (o.length / 12) * Math.max(0, o.qty);
      return { bf: bf, cost: bf * (o.price || 0) };
    },
    stairs: function (o) {
      var total = o.rise || 0, target = o.riser > 0 ? o.riser : 7.5;
      var risers = Math.max(1, Math.round(total / target));
      var rh = total / risers;
      var treads = Math.max(0, risers - 1);
      var run = treads * (o.tread || 0);
      var stringer = Math.sqrt(total * total + run * run);
      return { risers: risers, riserH: rh, treads: treads, run: run, stringer: stringer, angle: run > 0 ? Math.atan(total / run) * 180 / Math.PI : 0 };
    },
    dirt: function (o) {
      var bank = o.length * o.width * (o.depth / 12) / CUFT_PER_YD;
      var f = (o.factor || 0) / 100;
      var loose, needed;
      if (o.mode === "fill") { needed = bank / Math.max(0.05, 1 - f); loose = needed * (1 + (o.swell || 0) / 100); }
      else { loose = bank * (1 + f); needed = bank; }
      return { bank: bank, loose: loose, needed: needed, tons: (o.mode === "fill" ? needed : bank) * o.density, loads: Math.ceil(loose / Math.max(0.1, o.truck) - 1e-9) };
    }
  };
  window.JY = F;

  function ftin(inches) { var ft = Math.floor(inches / 12); var inch = inches - ft * 12; return ft + "' " + fmt(inch, 1) + '"'; }

  /* ---------- homepage quick calculator ---------- */
  var qc = $("#quickcalc");
  if (qc) {
    var mode = "concrete";
    var calc = function () {
      var L = num("qc-l"), W = num("qc-w"), D = num("qc-d");
      if (mode === "concrete") {
        var c = F.concrete({ shape: "slab", length: L, width: W, depth: D, waste: 10 });
        set("qc-a", fmt(c.cy, 2)); set("qc-a-l", "Cubic yards");
        set("qc-b", fmt(c.bags80, 0)); set("qc-b-l", "80 lb bags");
        set("qc-c", fmt(c.bags60, 0)); set("qc-c-l", "60 lb bags");
        $("#qc-link").href = $("#qc-link").getAttribute("data-concrete");
      } else {
        var g = F.gravel({ length: L, width: W, depth: D, density: 1.4, compact: 10 });
        set("qc-a", fmt(g.order, 2)); set("qc-a-l", "Cubic yards");
        set("qc-b", fmt(g.tons, 2)); set("qc-b-l", "Tons");
        set("qc-c", fmt(g.cy, 2)); set("qc-c-l", "Before compaction");
        $("#qc-link").href = $("#qc-link").getAttribute("data-gravel");
      }
    };
    $$(".seg button", qc).forEach(function (b) {
      b.addEventListener("click", function () {
        mode = b.getAttribute("data-mode");
        $$(".seg button", qc).forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        $("#qc-d-l").textContent = mode === "concrete" ? "Thickness" : "Depth";
        $("#qc-link").textContent = mode === "concrete" ? "Full concrete calculator →" : "Full gravel calculator →";
        calc();
      });
    });
    qc.addEventListener("input", calc);
    calc();
  }

  /* ---------- generic tool pages ---------- */
  var tool = document.body.getAttribute("data-tool");
  function bindTabs(attr, cb) {
    var btns = $$(".tabs button[" + attr + "]");
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        cb(b);
      });
    });
  }
  function onInput(fn) { var f = $("#calc"); if (f) { f.addEventListener("input", fn); f.addEventListener("change", fn); fn(); } }

  if (tool === "concrete") {
    var shape = "slab";
    var showShape = function () {
      $$("[data-for]").forEach(function (el) { el.hidden = el.getAttribute("data-for").split(" ").indexOf(shape) === -1; });
    };
    bindTabs("data-shape", function (b) { shape = b.getAttribute("data-shape"); showShape(); run(); });
    var run = function () {
      var r = F.concrete({ shape: shape, length: num("c-l"), width: num("c-w"), depth: num("c-d"), dia: num("c-dia"), height: num("c-h"), qty: num("c-q", 1) || 1, steps: num("c-steps"), riser: num("c-riser"), tread: num("c-tread"), platform: num("c-plat"), waste: num("c-waste"), price: num("c-price") });
      set("o-main", fmt(r.cy, 2));
      set("o-cf", fmt(r.cf, 1) + " cu ft");
      set("o-80", fmt(r.bags80, 0));
      set("o-60", fmt(r.bags60, 0));
      set("o-cost", money(r.cost));
    };
    showShape(); onInput(run);
  }

  if (tool === "gravel") {
    onInput(function () {
      var sel = $("#g-type"); var dens = parseFloat(sel.value) || 1.4;
      if (sel.value === "custom") { dens = num("g-dens") || 1.4; $("#g-custom").hidden = false; } else { $("#g-custom").hidden = true; }
      var r = F.gravel({ length: num("g-l"), width: num("g-w"), depth: num("g-d"), density: dens, compact: num("g-comp"), price: num("g-price") });
      set("o-main", fmt(r.tons, 2)); set("o-cy", fmt(r.order, 2) + " cu yd"); set("o-base", fmt(r.cy, 2) + " cu yd"); set("o-cost", money(r.cost));
    });
  }

  if (tool === "asphalt") {
    onInput(function () {
      var r = F.asphalt({ length: num("a-l"), width: num("a-w"), depth: num("a-d"), density: num("a-dens") || 145, waste: num("a-waste"), low: num("a-low"), high: num("a-high") });
      set("o-main", fmt(r.tons, 2)); set("o-area", fmt(r.area, 0) + " sq ft"); set("o-cost", money(r.low) + " – " + money(r.high));
    });
  }

  if (tool === "roof") {
    onInput(function () {
      var r = F.roof({ rise: num("r-rise"), run: num("r-run") || 12, overhang: num("r-over"), footprint: num("r-foot") });
      set("o-main", fmt(r.pitch, 2).replace(/\.00$/, "") ); 
      set("o-angle", fmt(r.angle, 1) + "°");
      set("o-common", ftin(r.common));
      set("o-rafter", ftin(r.rafter));
      set("o-mult", fmt(r.mult, 3));
      set("o-area", fmt(r.roofArea, 0) + " sq ft");
      var p = r.pitch, name = p < 2 ? "Low slope" : p <= 9 ? "Conventional slope" : "Steep slope";
      set("o-class", name);
    });
  }

  if (tool === "mulch") {
    onInput(function () {
      var r = F.mulch({ length: num("m-l"), width: num("m-w"), depth: num("m-d"), waste: num("m-waste") });
      set("o-main", fmt(r.cy, 2)); set("o-cf", fmt(r.cf, 1) + " cu ft"); set("o-2", fmt(r.bags2, 0)); set("o-3", fmt(r.bags3, 0));
    });
  }

  if (tool === "boardfoot") {
    onInput(function () {
      var r = F.boardfoot({ thick: num("b-t"), width: num("b-w"), length: num("b-l"), qty: num("b-q"), price: num("b-p") });
      set("o-main", fmt(r.bf, 2)); set("o-cost", money(r.cost)); set("o-lf", fmt(num("b-l") / 12 * num("b-q"), 1) + " lin ft");
    });
  }

  if (tool === "stairs") {
    onInput(function () {
      var r = F.stairs({ rise: num("s-rise"), riser: num("s-riser"), tread: num("s-tread") });
      set("o-main", String(r.risers));
      set("o-riser", fmt(r.riserH, 3) + '"');
      set("o-treads", String(r.treads));
      set("o-run", ftin(r.run));
      set("o-stringer", ftin(r.stringer));
      set("o-angle", fmt(r.angle, 1) + "°");
      var w = [];
      if (r.riserH > 7.75) w.push("Riser is over 7¾ in.");
      if (r.riserH < 4 && r.risers > 1) w.push("Riser is under 4 in.");
      if (num("s-tread") < 10) w.push("Tread is under 10 in.");
      set("o-warn", w.length ? w.join(" ") + " IRC residential stairs: max 7¾ in. riser, min 10 in. tread. Check your local code." : "");
    });
  }

  if (tool === "dirt") {
    var mode = "excavation";
    bindTabs("data-mode", function (b) {
      mode = b.getAttribute("data-mode");
      $("#d-factor-l").textContent = mode === "fill" ? "Shrinkage" : "Swell";
      $("#d-factor").value = mode === "fill" ? 15 : 25;
      $("#d-swell-wrap").hidden = mode !== "fill";
      run();
    });
    var run = function () {
      var r = F.dirt({ mode: mode, length: num("d-l"), width: num("d-w"), depth: num("d-d"), factor: num("d-factor"), swell: num("d-swell"), density: num("d-dens") || 1.3, truck: num("d-truck") || 10 });
      set("o-main", fmt(r.loose, 2));
      set("o-bank", fmt(r.bank, 2) + " cu yd");
      set("o-needed", fmt(r.needed, 2) + " cu yd");
      set("o-tons", fmt(r.tons, 1));
      set("o-loads", String(r.loads));
      set("o-bank-l", mode === "fill" ? "Compacted fill volume" : "Bank (in-ground) volume");
      set("o-needed-l", mode === "fill" ? "Bank yards to buy" : "Bank yards removed");
    };
    onInput(run);
  }

  /* ---------- solar generator picker ---------- */
  if (tool === "solar") {
    var MODELS = JSON.parse($("#solar-models").textContent);
    var recalc = function () {
      var wh = 0, peak = 0;
      $$(".pick-list .pick:has(input[type=checkbox])").forEach(function (row) {
        var on = $("input[type=checkbox]", row).checked;
        row.classList.toggle("on", on);
        if (!on) return;
        var w = parseFloat($("input[data-w]", row).value) || 0;
        var h = parseFloat($("input[data-h]", row).value) || 0;
        var qEl = $("input[data-q]", row); var q = qEl ? (parseFloat(qEl.value) || 1) : 1;
        wh += w * h * q; peak += w * q;
      });
      var need = wh / 0.85;
      set("o-main", fmt(need, 0));
      set("o-use", fmt(wh, 0) + " Wh");
      set("o-peak", fmt(peak, 0) + " W");
      var tier = need <= 600 ? "Compact (under 600 Wh)" : need <= 1300 ? "1 kWh class" : need <= 2500 ? "2 kWh class" : need <= 4500 ? "4 kWh class" : "Expandable / stacked system";
      set("o-tier", tier);
      var fits = MODELS.filter(function (m) { return m.wh >= need && m.w >= peak; }).sort(function (a, b) { return a.wh - b.wh; });
      var best = fits[0];
      var html = MODELS.slice().sort(function (a, b) { return a.wh - b.wh; }).map(function (m) {
        var ok = m.wh >= need && m.w >= peak;
        var tag = m === best ? '<span class="tag">Best fit</span>' : ok ? '<span class="tag ok">Fits</span>' : '<span class="tag no">' + (m.w < peak ? "Output too low" : "Capacity too small") + "</span>";
        return '<div class="model' + (m === best ? " best" : "") + '"><h3>' + m.name + "</h3>" + tag +
          '<p class="specs">' + m.wh.toLocaleString("en-US") + " Wh capacity · " + m.w.toLocaleString("en-US") + " W AC output · " + m.surge.toLocaleString("en-US") + " W surge</p>" +
          '<a href="' + m.url + '" target="_blank" rel="noopener sponsored" data-affiliate-ready="true">View on ' + m.brand + " →</a></div>";
      }).join("");
      if (!best) html = '<p class="note">No single unit listed covers this load. Consider a larger expandable system, or split loads across units.</p>' + html;
      $("#models").innerHTML = html;
    };
    $("#calc").addEventListener("input", recalc);
    $("#calc").addEventListener("change", recalc);
    recalc();
  }

  /* ---------- trade software matcher ---------- */
  if (tool === "software") {
    var SW = JSON.parse($("#sw-data").textContent);
    var state = { trade: null, crew: null, need: null };
    $$(".choices").forEach(function (g) {
      var key = g.getAttribute("data-key");
      $$("button", g).forEach(function (b) {
        b.addEventListener("click", function () {
          state[key] = b.getAttribute("data-val");
          $$("button", g).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          render();
        });
      });
    });
    function render() {
      if (!state.trade || !state.crew || !state.need) { return; }
      var scored = SW.map(function (s) {
        var score = (s.crew[state.crew] || 0) + (s.need[state.need] || 0) + (s.trade[state.trade] || 0);
        return { s: s, score: score };
      }).sort(function (a, b) { return b.score - a.score; });
      set("o-main-name", scored[0].s.name);
      $("#models").innerHTML = scored.map(function (x, i) {
        var s = x.s;
        return '<div class="model' + (i === 0 ? " best" : "") + '"><h3>' + s.name + "</h3>" + (i === 0 ? '<span class="tag">Top match</span>' : '<span class="tag ok">#' + (i + 1) + "</span>") +
          '<p class="why">' + s.why + "</p>" +
          '<a href="' + s.url + '" target="_blank" rel="noopener sponsored" data-affiliate-ready="true">Visit ' + s.name + " →</a></div>";
      }).join("");
    }
  }

  /* ---------- nav + service worker ---------- */
  var mb = $(".menu-btn"), nm = $("#nav-mobile");
  if (mb && nm) mb.addEventListener("click", function () { var o = nm.classList.toggle("open"); mb.setAttribute("aria-expanded", o ? "true" : "false"); });
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    var dd = parseInt(document.body.getAttribute("data-depth") || "0", 10) || 0;
    var depth = dd > 0 ? "../".repeat(dd) : "./";
    window.addEventListener("load", function () { navigator.serviceWorker.register(depth + "sw.js").catch(function () {}); });
  }

  /* Support form: stay on the page. Web3Forms first, then FormSubmit, then an email fallback. */
  (function () {
    var form = document.querySelector("form.support-form");
    if (!form) return;
    function cfg() {
      var c = window.JSY_FORMS || {};
      return {
        web3Endpoint: c.web3Endpoint || "https://api.web3forms.com/submit",
        web3AccessKey: c.web3AccessKey || "",
        formsubmit: c.formsubmit || "https://formsubmit.co/ajax/80d4e7c60a9b2b49782177cb194f06a1",
        contactEmail: c.contactEmail || "support@jobsiteyard.com"
      };
    }
    function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim()); }
    function localPreviewBlocksForms() {
      if (navigator.webdriver) return false;
      var host = location.hostname;
      var port = location.port;
      if (host === "127.0.0.1" || host === "::1" || host === "[::1]") return true;
      if (host === "localhost" && port !== "" && port !== "80" && port !== "443") return true;
      return false;
    }
    function postJson(url, data) {
      if (localPreviewBlocksForms()) return Promise.resolve({ ok: false });
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
      return fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data), signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (timer) clearTimeout(timer);
            var s = j && j.success;
            return { ok: r.ok && (s === true || s === "true") };
          });
        })
        .catch(function () { if (timer) clearTimeout(timer); return { ok: false }; });
    }
    function statusEl() {
      var s = form.querySelector(".form-status");
      if (!s) {
        s = document.createElement("p");
        s.className = "form-status";
        s.setAttribute("role", "status");
        form.appendChild(s);
      }
      return s;
    }
    function fallback(status) {
      var email = cfg().contactEmail;
      var data = {};
      new FormData(form).forEach(function (v, k) { if (String(k).charAt(0) !== "_") data[k] = v; });
      var lines = Object.keys(data).map(function (k) { return k + ": " + data[k]; });
      var href = "mailto:" + email + "?subject=" + encodeURIComponent("JobsiteYard support request") + "&body=" + encodeURIComponent(lines.join(String.fromCharCode(10)));
      status.className = "form-status error";
      status.innerHTML = 'We could not send your message just now. Please email <a href="' + href + '">' + email + '</a>. Your details are included in the email.';
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = statusEl();
      var submit = form.querySelector("[type=submit]");
      var honey = form.querySelector("[name=_honey]");
      if (honey && honey.value) {
        status.className = "form-status ok";
        status.textContent = "Thanks — your message was sent.";
        return;
      }
      var email = form.querySelector("[name=email]");
      if (!form.checkValidity()) {
        status.className = "form-status error";
        status.textContent = "Please fill in your name, a valid email, and a message.";
        form.reportValidity();
        return;
      }
      if (email && !validEmail(email.value)) {
        status.className = "form-status error";
        status.textContent = "Enter a valid email address.";
        email.focus();
        return;
      }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      if (submit) { submit.disabled = true; submit.dataset.label = submit.textContent; submit.textContent = "Sending…"; }
      status.className = "form-status";
      status.textContent = "";
      var c = cfg();
      var chain = Promise.resolve({ ok: false });
      if (c.web3AccessKey) {
        var primary = { access_key: c.web3AccessKey, subject: data._subject || "JobsiteYard Support Request", from_name: "JobsiteYard" };
        Object.keys(data).forEach(function (k) { if (String(k).charAt(0) !== "_") primary[k] = data[k]; });
        chain = postJson(c.web3Endpoint, primary);
      }
      chain.then(function (res) {
        if (res.ok) return res;
        return postJson(c.formsubmit, data);
      }).then(function (res) {
        if (submit) { submit.disabled = false; submit.textContent = submit.dataset.label || "Send message"; }
        if (res.ok) {
          status.className = "form-status ok";
          status.textContent = "Thanks — your message was sent.";
          form.reset();
          return;
        }
        fallback(status);
      });
    });
  })();

})();
