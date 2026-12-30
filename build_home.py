#!/usr/bin/env python3
"""Generate the JobsiteYard static site into www/. All links are relative."""
import json, os, html
ROOT = "/workspace/jobsiteyard/www"
SITE = "https://jobsiteyard.com"
V = "1"

TOOLS = [
 dict(slug="concrete-calculator", name="Concrete", full="Concrete Calculator", img="tool-concrete", short="Slabs, footings, columns & stairs", alt="Worker finishing a freshly poured concrete slab at sunset"),
 dict(slug="gravel-calculator", name="Gravel", full="Gravel Calculator", img="tool-gravel", short="Cubic yards and tons of stone", alt="Crushed gravel driveway at golden hour"),
 dict(slug="asphalt-calculator", name="Asphalt", full="Asphalt Paving Calculator", img="tool-asphalt", short="Hot-mix tons and cost range", alt="Asphalt paver laying fresh asphalt at sunset"),
 dict(slug="roof-pitch-calculator", name="Roof Pitch", full="Roof Pitch & Rafter Calculator", img="tool-roof", short="Pitch, angle, rafter length", alt="Wood roof rafters silhouetted against a golden sunset"),
 dict(slug="mulch-calculator", name="Mulch", full="Mulch Calculator", img="tool-mulch", short="Cubic yards and bags", alt="Fresh dark mulch in a landscaped garden bed"),
 dict(slug="board-foot-calculator", name="Board Foot", full="Board Foot & Lumber Calculator", img="tool-lumber", short="Board feet and lumber cost", alt="Stacks of dimensional lumber at a framing jobsite"),
 dict(slug="stair-calculator", name="Stairs", full="Stair Stringer Calculator", img="tool-stairs", short="Risers, run & stringer length", alt="Carpenter framing wooden stair stringers"),
 dict(slug="dirt-calculator", name="Dirt & Fill", full="Dirt & Fill Calculator", img="tool-dirt", short="Yards, tons & truck loads", alt="Excavator loading a dump truck with dirt at golden hour"),
 dict(slug="solar-generator-picker", name="Solar Generator", full="Solar Generator Picker", img="tool-solar", short="Match a power station to your load", alt="Portable power station and solar panel on a construction site"),
 dict(slug="trade-software-matcher", name="Trade Software", full="Trade Software Matcher", img="tool-software", short="Find field-service software", alt="Contractor in a hi-vis vest using a tablet on a jobsite"),
]

APPLE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.63c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.39 0 1.78.74 3 .72 1.24-.02 2.02-1.12 2.78-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.39-.92-2.41-3.69zM14.1 5.9c.63-.77 1.06-1.83.94-2.9-.91.04-2.01.61-2.67 1.37-.59.68-1.1 1.76-.96 2.8 1.01.08 2.05-.51 2.69-1.27z"/></svg>'
PLAY = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.7 2.2l-.1.1z" fill="#34A853"/><path d="M16.1 15.6l-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1 .6 1 1.5 0 2.1l-3.7 2.1h-.1z" fill="#FBBC04"/><path d="M16.2 15.5L13 12.3 3.6 21.7c.3.4.9.4 1.6 0l11-6.2" fill="#EA4335"/><path d="M16.2 8.5L5.2 2.3c-.7-.4-1.3-.3-1.6 0L13 11.7l3.2-3.2z" fill="#4285F4"/></svg>'

def badges(p):
    return f'''<div class="badges">
<a class="store-badge" href="{p}#apps" aria-label="Download for iOS — coming soon">{APPLE}<span><small>Coming soon on the</small><strong>App Store</strong></span></a>
<a class="store-badge" href="https://play.google.com/store/apps/details?id=com.jobsiteyard.app" aria-label="Download JobsiteYard on Google Play">{PLAY}<span><small>Get it on</small><strong>Google Play</strong></span></a>
</div>'''

def header(p, current=""):
    def cur(x): return ' aria-current="page"' if current == x else ""
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="wrap nav">
<a class="brand" href="{p or './'}" aria-label="JobsiteYard home"><img src="{p}assets/apple-touch-icon.png" alt="" width="36" height="36"><span class="brand-text"><strong>Jobsite<span>Yard</span></strong></span></a>
<nav class="nav-links" aria-label="Main"><a href="{p}#tools"{cur("tools")}>Calculators</a><a href="{p}solar-generator-picker/"{cur("solar")}>Solar Picker</a><a href="{p}trade-software-matcher/"{cur("software")}>Software Matcher</a><a href="{p}#apps">Apps</a></nav>
<a class="btn btn-amber btn-sm nav-cta" href="{p}#tools">Open Tools</a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav-mobile" aria-label="Open menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
</div>
<nav class="nav-mobile" id="nav-mobile" aria-label="Mobile"><div class="wrap"><a href="{p or './'}">Home</a><a href="{p}#tools">Calculators</a><a href="{p}solar-generator-picker/">Solar Picker</a><a href="{p}trade-software-matcher/">Software Matcher</a><a href="{p}#apps">Apps</a><a href="{p}privacy/">Privacy</a><a class="btn btn-amber btn-block" href="{p}#tools">Open Tools</a></div></nav>
</header>'''

def footer(p):
    links = "".join(f'<a href="{p}{t["slug"]}/">{t["name"]}</a>' for t in TOOLS[:4])
    return f'''<footer class="footer"><div class="wrap"><div class="foot-row"><a class="brand" href="{p or './'}"><img src="{p}assets/apple-touch-icon.png" alt="" width="30" height="30"><span class="brand-text"><strong>Jobsite<span>Yard</span></strong></span></a><nav aria-label="Footer"><a href="{p}#tools">All calculators</a>{links}<a href="{p}#apps">Apps</a><a href="{p}privacy/">Privacy Policy</a><a href="{p}terms/">Terms</a></nav></div>
<p class="legal">© 2026 JobsiteYard · Results are estimates for planning; verify quantities with your supplier and follow local building codes. Product links may be affiliate links.</p></div></footer>'''

def page(path, title, desc, body, p, schema=None, body_attrs="", og_img="assets/img/og-jobsiteyard.jpg"):
    canon = SITE + "/" + path
    ld = "".join(f'<script type="application/ld+json">{json.dumps(s, separators=(",", ":"))}</script>\n' for s in (schema or []))
    doc = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="JobsiteYard">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}/{og_img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#090E1A">
<!-- Apple Smart App Banner placeholder: replace APP_STORE_ID once the iOS app is published -->
<meta name="apple-itunes-app" content="app-id=APP_STORE_ID">
<link rel="icon" href="{p}assets/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="{p}assets/apple-touch-icon.png">
<link rel="manifest" href="{p}manifest.webmanifest">
<link rel="preload" as="font" type="font/woff2" href="{p}assets/fonts/SpaceGrotesk-700-latin.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="{p}assets/fonts/Inter-400-latin.woff2" crossorigin>
<link rel="stylesheet" href="{p}assets/styles.css?v={V}">
{ld}</head>
<body{body_attrs}>
{body}
<script src="{p}assets/app.js?v={V}" defer></script>
</body>
</html>
'''
    full = os.path.join(ROOT, path, "index.html") if path else os.path.join(ROOT, "index.html")
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w").write(doc)

def side(p, exclude):
    items = "".join(f'<li><a href="{p}{t["slug"]}/">{t["full"]} <span aria-hidden="true">→</span></a></li>' for t in TOOLS if t["slug"] != exclude)
    return f'<aside class="side"><h3>More jobsite tools</h3><ul>{items}</ul></aside>'

def tool_schema(t, desc, faqs):
    url = f'{SITE}/{t["slug"]}/'
    s = [
      {"@context":"https://schema.org","@type":"WebApplication","name":t["full"],"url":url,"description":desc,"applicationCategory":"UtilitiesApplication","operatingSystem":"Any (web browser), iOS, Android","browserRequirements":"Requires JavaScript","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"isPartOf":{"@type":"WebSite","name":"JobsiteYard","url":SITE+"/"}},
      {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"JobsiteYard","item":SITE+"/"},{"@type":"ListItem","position":2,"name":t["full"],"item":url}]}
    ]
    if faqs:
        s.append({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]})
    return s

def faq_html(faqs):
    return '<div class="faq">' + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q,a in faqs) + "</div>"

def tool_page(slug, title, desc, h1, lead, calc_html, prose, faqs, tool_key, extra_head=""):
    t = next(x for x in TOOLS if x["slug"] == slug)
    p = "../"
    body = f'''{header(p, "solar" if "solar" in slug else "software" if "software" in slug else "")}
<main id="main">
<section class="tool-hero">
<img class="hero-bg" src="{p}assets/img/{t["img"]}.webp" alt="{t["alt"]}" width="1152" height="864" fetchpriority="high" decoding="async">
<div class="wrap"><p class="crumbs"><a href="{p}">JobsiteYard</a> <span aria-hidden="true">/</span> {t["full"]}</p><h1>{h1}</h1><p class="lead">{lead}</p></div>
</section>
<div class="wrap tool-wrap" id="calc-anchor">
{calc_html}
</div>
<section class="prose"><div class="wrap prose-grid"><article>
{prose}
<h2>Frequently asked questions</h2>
{faq_html(faqs)}
</article>
{side(p, slug)}
</div></section>
</main>
{footer(p)}'''
    page(slug + "/", title, desc, body, p, tool_schema(t, desc, faqs), f' class="tool" data-tool="{tool_key}" data-depth="1"')

def fld(id_, label, value, unit="", step="any", extra=""):
    u = f'<span>{unit}</span>' if unit else ""
    return f'<div class="fld" {extra}><label for="{id_}">{label}</label><div class="unit"><input id="{id_}" type="number" inputmode="decimal" min="0" step="{step}" value="{value}">{u}</div></div>'

def sel(id_, label, options, extra=""):
    opts = "".join(f'<option value="{v}"{" selected" if i==0 else ""}>{n}</option>' for i,(v,n) in enumerate(options))
    return f'<div class="fld" {extra}><label for="{id_}">{label}</label><select id="{id_}">{opts}</select></div>'

def out(id_, label, wide=False, lid=None):
    l = f' id="{lid}"' if lid else ""
    return f'<div class="out{" wide" if wide else ""}"><small{l}>{label}</small><strong id="{id_}">—</strong></div>'

def calc_shell(inputs, main_label, main_id, main_unit, outs, note, extra_out=""):
    unit = f"<small>{main_unit}</small>" if main_unit else ""
    return f'''<div class="calc" id="calc">
<div class="calc-in">{inputs}</div>
<div class="calc-out" aria-live="polite"><p class="lbl">{main_label}</p><p class="big"><span id="{main_id}">—</span>{unit}</p>
<div class="outs">{outs}</div>{extra_out}
<p class="note">{note}</p></div>
</div>'''

# ---------------- HOME ----------------
def home():
    p = ""
    cards = "".join(f'''<a class="card" href="{t["slug"]}/"><div class="ph"><img src="assets/img/{t["img"]}.webp" alt="{t["alt"]}" width="1152" height="864" loading="lazy" decoding="async"></div><div class="cb"><h3>{t["full"].replace(" Calculator","").replace(" &amp;"," &")}</h3><p>{t["short"]}</p><span class="go">Open →</span></div></a>''' for t in TOOLS)
    body = f'''{header(p)}
<main id="main">
<section class="hero">
<img class="hero-bg" src="assets/img/hero-jobsite.webp" alt="Tower crane and concrete pump truck on a construction jobsite at golden hour" width="1280" height="720" fetchpriority="high" decoding="async">
<div class="wrap hero-inner">
<div class="hero-copy">
<p class="eyebrow">Free contractor calculators</p>
<h1>Jobsite Math,<br>Solved Fast.</h1>
<p class="hero-sub">Concrete, gravel, roofing, stairs and more — instant answers, online or off.</p>
{badges(p)}
</div>
<div class="glass" id="quickcalc" role="region" aria-label="Quick calculator">
<h2 class="qc-title">Quick Calculator</h2>
<div class="seg" role="tablist" aria-label="Material"><button type="button" role="tab" data-mode="concrete" aria-selected="true">Concrete</button><button type="button" role="tab" data-mode="gravel" aria-selected="false">Gravel</button></div>
<div class="fgrid">
<div class="fld"><label for="qc-l">Length</label><div class="unit"><input id="qc-l" type="number" inputmode="decimal" min="0" step="any" value="20"><span>ft</span></div></div>
<div class="fld"><label for="qc-w">Width</label><div class="unit"><input id="qc-w" type="number" inputmode="decimal" min="0" step="any" value="10"><span>ft</span></div></div>
<div class="fld full"><label for="qc-d" id="qc-d-l">Thickness</label><div class="unit"><input id="qc-d" type="number" inputmode="decimal" min="0" step="any" value="4"><span>in</span></div></div>
</div>
<div class="qc-out" aria-live="polite"><div><small id="qc-a-l">Cubic yards</small><strong id="qc-a">—</strong></div><div><small id="qc-b-l">80 lb bags</small><strong id="qc-b">—</strong></div><div><small id="qc-c-l">60 lb bags</small><strong id="qc-c">—</strong></div></div>
<div class="qc-more"><a id="qc-link" href="concrete-calculator/" data-concrete="concrete-calculator/" data-gravel="gravel-calculator/">Full concrete calculator →</a><div class="qc-chips"><a href="#tools">All 10 tools</a></div></div>
</div>
</div>
<div class="hero-strip"><div class="wrap"><ul><li><strong>10</strong> Jobsite Tools</li><li><strong>100%</strong> Free, No Sign-Up</li><li><strong>Offline</strong> Works On Site</li></ul></div></div>
</section>

<section class="section" id="tools"><div class="wrap">
<div class="head"><h2>Pick a Tool</h2><p>Every calculator runs instantly in your browser.</p></div>
<div class="cards">{cards}</div>
</div></section>

<section class="section steps"><div class="wrap">
<div class="head"><h2>How It Works</h2></div>
<ol class="step-grid"><li><span class="num">01</span><h3>Choose a Tool</h3><p>Pick the material or job you're estimating.</p></li><li><span class="num">02</span><h3>Enter Measurements</h3><p>Type dimensions — results update instantly.</p></li><li><span class="num">03</span><h3>Order With Confidence</h3><p>Get yards, bags, tons, or the right product match.</p></li></ol>
</div></section>

<section class="section apps" id="apps"><img class="apps-bg" src="assets/img/hero-jobsite.webp" alt="" width="1280" height="720" loading="lazy" decoding="async"><div class="wrap">
<div><span class="pill-soon">Available on Android</span><h2>JobsiteYard for iOS &amp; Android</h2><p>All 10 tools in your pocket, fully offline on the jobsite. Download now on Google Play. The iPhone app is coming soon to the App Store.</p>
{badges(p)}</div>
<img class="icon-big" src="assets/apple-touch-icon.png" alt="JobsiteYard app icon" width="150" height="150" loading="lazy">
</div></section>
</main>
{footer(p)}'''
    schema = [
      {"@context":"https://schema.org","@type":"WebSite","name":"JobsiteYard","url":SITE+"/","description":"Free contractor and jobsite calculators: concrete, gravel, asphalt, roof pitch, mulch, lumber, stairs, dirt, solar generator picker and trade software matcher."},
      {"@context":"https://schema.org","@type":"WebApplication","name":"JobsiteYard","url":SITE+"/","applicationCategory":"UtilitiesApplication","operatingSystem":"Any (web browser), iOS, Android","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"description":"A suite of 10 free jobsite calculators and pickers for contractors and DIYers."},
      {"@context":"https://schema.org","@type":"ItemList","name":"JobsiteYard tools","itemListElement":[{"@type":"ListItem","position":i+1,"name":t["full"],"url":f'{SITE}/{t["slug"]}/'} for i,t in enumerate(TOOLS)]}
    ]
    page("", "JobsiteYard — Free Contractor & Jobsite Calculators", "Free jobsite calculators for concrete, gravel, asphalt, roof pitch, mulch, lumber, stairs and dirt, plus a solar generator picker and trade software matcher. Works offline.", body, p, schema, ' class="home" data-depth="0"')

home()
print("home ok")
