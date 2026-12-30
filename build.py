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

# ---------------- CONCRETE ----------------
tool_page("concrete-calculator",
 "Concrete Calculator — Cubic Yards, Bags & Cost | JobsiteYard",
 "Free concrete calculator for slabs, footings, columns and stairs. Get cubic yards, 60 lb and 80 lb bag counts, and estimated material cost instantly.",
 "Concrete Calculator", "Slabs, footings, columns and stairs — cubic yards, bags and cost in seconds.",
 calc_shell(
  '<h2>Project dimensions</h2><div class="tabs" role="tablist" aria-label="Shape"><button type="button" role="tab" data-shape="slab" aria-selected="true">Slab</button><button type="button" role="tab" data-shape="footing" aria-selected="false">Footing</button><button type="button" role="tab" data-shape="column" aria-selected="false">Column / Sonotube</button><button type="button" role="tab" data-shape="stairs" aria-selected="false">Stairs</button></div><div class="fgrid">'
  + fld("c-l","Length","20","ft",extra='data-for="slab footing"')
  + fld("c-w","Width","10","ft",extra='data-for="slab footing stairs"')
  + fld("c-d","Thickness / depth","4","in",extra='data-for="slab footing"')
  + fld("c-dia","Diameter","12","in",extra='data-for="column"')
  + fld("c-h","Height / depth","4","ft",extra='data-for="column"')
  + fld("c-q","Quantity","6","",step="1",extra='data-for="column"')
  + fld("c-steps","Number of steps","5","",step="1",extra='data-for="stairs"')
  + fld("c-riser","Riser height","7","in",extra='data-for="stairs"')
  + fld("c-tread","Tread depth","11","in",extra='data-for="stairs"')
  + fld("c-plat","Top platform depth (optional)","0","in",extra='data-for="stairs"')
  + fld("c-waste","Extra for waste","10","%")
  + sel("c-price","Ready-mix price per cu yd",[("160","$160 (edit to your quote)"),("140","$140"),("180","$180"),("200","$200")])
  + '</div><p class="hint">Tip: measure in feet; thickness, diameter and risers in inches.</p>',
  "Concrete needed", "o-main", "cu yd",
  out("o-cf","Volume") + out("o-80","80 lb bags") + out("o-60","60 lb bags") + out("o-cost","Est. ready-mix cost"),
  "Includes your waste allowance. Bag yields: 80 lb ≈ 0.60 cu ft, 60 lb ≈ 0.45 cu ft. Cost uses the price you select and excludes delivery, tax and labor."),
 '''<h2>How the concrete calculator works</h2>
<p>Concrete is ordered by the cubic yard. JobsiteYard converts your measurements to cubic feet, divides by 27, and adds your waste allowance so you don't come up short mid-pour.</p>
<p class="formula">Cubic yards = length (ft) × width (ft) × thickness (ft) ÷ 27</p>
<h3>Slabs and footings</h3><p>Multiply length by width by thickness. A 20 ft × 10 ft slab at 4 in. thick is 200 × 0.333 = 66.7 cu ft, or 2.47 cu yd before waste.</p>
<h3>Columns and Sonotubes</h3><p>Round forms use the cylinder formula: π × radius² × height, multiplied by the number of columns.</p>
<h3>Stairs</h3><p>Solid concrete stairs are calculated as stacked steps: each step adds one riser of concrete over the treads below it, plus an optional top platform.</p>
<h2>Bags per cubic yard</h2>
<table><thead><tr><th>Bag size</th><th>Yield per bag</th><th>Bags per cubic yard</th></tr></thead><tbody><tr><td>80 lb</td><td>0.60 cu ft</td><td>45</td></tr><tr><td>60 lb</td><td>0.45 cu ft</td><td>60</td></tr><tr><td>40 lb</td><td>0.30 cu ft</td><td>90</td></tr></tbody></table>
<p>For anything over about one cubic yard, ready-mix delivery is usually faster and more consistent than mixing bags.</p>''',
 [("How many 80 lb bags are in a cubic yard of concrete?","About 45 bags. An 80 lb bag of concrete mix yields roughly 0.60 cubic feet, and a cubic yard is 27 cubic feet."),
  ("How much extra concrete should I order?","Most contractors add 5–10% for waste, spillage, and uneven subgrade. The calculator defaults to 10%."),
  ("How do I calculate concrete for a round column?","Use π × radius² × height. Enter the diameter and height on the Column / Sonotube tab and the calculator does the rest.")],
 "concrete")

# ---------------- GRAVEL ----------------
tool_page("gravel-calculator",
 "Gravel Calculator — Cubic Yards & Tons | JobsiteYard",
 "Free gravel calculator: enter length, width and depth to get cubic yards and tons of gravel, crushed stone or rock, with a compaction allowance.",
 "Gravel Calculator", "Cubic yards and tons for driveways, bases and drainage — with compaction built in.",
 calc_shell(
  '<h2>Area &amp; material</h2><div class="fgrid">'
  + fld("g-l","Length","30","ft") + fld("g-w","Width","12","ft") + fld("g-d","Depth","4","in")
  + sel("g-type","Material",[("1.4","Gravel / crushed stone (~1.4 t/yd³)"),("1.35","Pea gravel (~1.35 t/yd³)"),("1.5","Crushed limestone (~1.5 t/yd³)"),("1.25","River rock (~1.25 t/yd³)"),("custom","Custom density")])
  + fld("g-dens","Custom density","1.4","t/yd³",extra='id="g-custom" hidden')
  + fld("g-comp","Compaction allowance","10","%")
  + fld("g-price","Price per ton (optional)","45","$")
  + '</div>',
  "Gravel to order", "o-main", "tons",
  out("o-cy","Order volume") + out("o-base","Volume before compaction") + out("o-cost","Est. material cost", True),
  "Densities are typical values and vary by stone and moisture. Confirm tonnage with your supplier."),
 '''<h2>How the gravel calculator works</h2>
<p>Gravel is sold by the cubic yard or by the ton. The calculator finds the volume of your area, adds a compaction allowance, then converts to tons using the material density.</p>
<p class="formula">Cubic yards = length (ft) × width (ft) × depth (ft) ÷ 27<br>Tons = cubic yards × density (tons per cubic yard)</p>
<h2>Typical gravel depths</h2>
<table><thead><tr><th>Project</th><th>Typical depth</th></tr></thead><tbody><tr><td>Walkway or patio base</td><td>2–4 in.</td></tr><tr><td>Residential driveway</td><td>4–6 in.</td></tr><tr><td>Driveway base over soft soil</td><td>6–8 in.</td></tr><tr><td>Drainage / French drain</td><td>Varies by trench</td></tr></tbody></table>
<p>Depths are common rules of thumb, not engineering specifications.</p>''',
 [("How many tons are in a cubic yard of gravel?","Most gravel and crushed stone weighs about 1.4 tons per cubic yard, though it varies with stone type and moisture."),
  ("Why add a compaction allowance?","Gravel settles and compacts when rolled or driven on, so ordering about 10% extra helps you reach the finished depth."),
  ("How deep should a gravel driveway be?","A common range is 4–6 inches of compacted gravel, sometimes more over soft ground.")],
 "gravel")

# ---------------- ASPHALT ----------------
tool_page("asphalt-calculator",
 "Asphalt Calculator — Tons of Hot Mix & Cost | JobsiteYard",
 "Free asphalt paving calculator for driveways and parking lots. Enter area and thickness to estimate tons of hot-mix asphalt and a typical cost range.",
 "Asphalt Paving Calculator", "Tons of hot-mix asphalt and a typical installed cost range for driveways and lots.",
 calc_shell(
  '<h2>Paving area</h2><div class="fgrid">'
  + fld("a-l","Length","40","ft") + fld("a-w","Width","12","ft") + fld("a-d","Compacted thickness","3","in")
  + fld("a-dens","Asphalt density","145","lb/ft³") + fld("a-waste","Extra for waste","5","%")
  + fld("a-low","Installed cost, low","3","$/sq ft") + fld("a-high","Installed cost, high","7","$/sq ft")
  + '</div>',
  "Hot-mix asphalt", "o-main", "tons",
  out("o-area","Paving area") + out("o-cost","Typical installed range"),
  "Density defaults to 145 lb/cu ft for compacted hot-mix. Cost range is editable and varies widely by region, base prep and thickness."),
 '''<h2>How the asphalt calculator works</h2>
<p>Hot-mix asphalt is ordered by the ton. The calculator multiplies your paving area by the compacted thickness to get volume, then converts volume to weight using asphalt density.</p>
<p class="formula">Tons = area (sq ft) × thickness (ft) × density (lb/cu ft) ÷ 2,000</p>
<h2>Common compacted thicknesses</h2>
<table><thead><tr><th>Use</th><th>Typical compacted thickness</th></tr></thead><tbody><tr><td>Residential driveway</td><td>2–3 in.</td></tr><tr><td>Parking lot (light traffic)</td><td>3–4 in.</td></tr><tr><td>Heavy truck traffic</td><td>4 in. or more, per design</td></tr></tbody></table>
<p>A useful rule of thumb: one square yard at 1 inch thick weighs roughly 110 lb.</p>''',
 [("How many tons of asphalt do I need for a driveway?","Multiply length × width × thickness in feet to get cubic feet, multiply by about 145 lb per cubic foot, and divide by 2,000. A 40 × 12 ft driveway at 3 in. is about 8.7 tons before waste."),
  ("How thick should an asphalt driveway be?","Most residential asphalt driveways are 2–3 inches of compacted asphalt over a compacted gravel base."),
  ("Is the cost estimate a quote?","No. It is a rough range based on the per-square-foot figures you enter. Get local quotes for actual pricing.")],
 "asphalt")

# ---------------- ROOF ----------------
tool_page("roof-pitch-calculator",
 "Roof Pitch Calculator — Pitch, Angle & Rafter Length | JobsiteYard",
 "Free roof pitch and rafter calculator. Convert rise and run to roof pitch (X:12), angle in degrees, common rafter length, and roof area multiplier.",
 "Roof Pitch &amp; Rafter Calculator", "Turn rise and run into pitch, angle, rafter length and roof area.",
 calc_shell(
  '<h2>Rise &amp; run</h2><div class="fgrid">'
  + fld("r-rise","Rise","72","in") + fld("r-run","Run","144","in")
  + fld("r-over","Overhang (horizontal)","12","in") + fld("r-foot","Building footprint area","1500","sq ft")
  + '</div><p class="hint">Measure rise and run in the same units (inches is typical).</p>',
  "Roof pitch", "o-main", ": 12",
  out("o-angle","Angle") + out("o-class","Slope class") + out("o-common","Common rafter (wall to ridge)") + out("o-rafter","Rafter incl. overhang") + out("o-mult","Roof area multiplier") + out("o-area","Est. roof surface area"),
  "Rafter lengths are measured along the top edge and exclude ridge-board thickness adjustments. Roof area assumes a simple gable or hip of uniform pitch."),
 '''<h2>How roof pitch is calculated</h2>
<p>Roof pitch is the rise in inches for every 12 inches of horizontal run. A roof that rises 6 inches over 12 inches of run is a 6:12 pitch.</p>
<p class="formula">Pitch = rise ÷ run × 12<br>Angle = arctan(rise ÷ run)<br>Rafter length = √(run² + rise²)<br>Area multiplier = √(1 + (rise ÷ run)²)</p>
<h2>Pitch to angle and multiplier</h2>
<table><thead><tr><th>Pitch</th><th>Angle</th><th>Area multiplier</th></tr></thead><tbody>
<tr><td>2:12</td><td>9.5°</td><td>1.014</td></tr><tr><td>4:12</td><td>18.4°</td><td>1.054</td></tr><tr><td>6:12</td><td>26.6°</td><td>1.118</td></tr><tr><td>8:12</td><td>33.7°</td><td>1.202</td></tr><tr><td>10:12</td><td>39.8°</td><td>1.302</td></tr><tr><td>12:12</td><td>45.0°</td><td>1.414</td></tr></tbody></table>
<p>Multiply the building footprint (including overhangs) by the area multiplier to estimate roof surface area for shingle orders.</p>''',
 [("What does a 6/12 roof pitch mean?","The roof rises 6 inches for every 12 inches of horizontal run, an angle of about 26.6 degrees."),
  ("How do I find rafter length?","Use the Pythagorean theorem: rafter length = square root of run squared plus rise squared. Add the overhang measured along the slope."),
  ("What is the roof pitch multiplier?","It converts flat footprint area to sloped roof area. For a 6:12 roof the multiplier is about 1.118.")],
 "roof")

# ---------------- MULCH ----------------
tool_page("mulch-calculator",
 "Mulch Calculator — Cubic Yards & Bags | JobsiteYard",
 "Free mulch calculator: enter bed length, width and depth to find cubic yards of mulch and how many 2 cu ft or 3 cu ft bags to buy.",
 "Mulch Calculator", "Cubic yards and bag counts for beds, borders and playgrounds.",
 calc_shell(
  '<h2>Bed size</h2><div class="fgrid">'
  + fld("m-l","Length","20","ft") + fld("m-w","Width","8","ft") + fld("m-d","Depth","3","in") + fld("m-waste","Extra allowance","0","%")
  + '</div>',
  "Mulch needed", "o-main", "cu yd",
  out("o-cf","Volume") + out("o-2","2 cu ft bags") + out("o-3","3 cu ft bags"),
  "For irregular beds, split them into rectangles and add the results."),
 '''<h2>How the mulch calculator works</h2>
<p>Multiply the bed area by the mulch depth to get cubic feet, then divide by 27 for cubic yards or by the bag size for bag counts.</p>
<p class="formula">Cubic yards = length (ft) × width (ft) × depth (ft) ÷ 27<br>Bags = cubic feet ÷ bag size (2 or 3 cu ft)</p>
<h2>Quick coverage guide</h2>
<table><thead><tr><th>Amount</th><th>Covers at 2 in.</th><th>Covers at 3 in.</th></tr></thead><tbody><tr><td>1 cubic yard</td><td>162 sq ft</td><td>108 sq ft</td></tr><tr><td>2 cu ft bag</td><td>12 sq ft</td><td>8 sq ft</td></tr><tr><td>3 cu ft bag</td><td>18 sq ft</td><td>12 sq ft</td></tr></tbody></table>''',
 [("How many bags of mulch are in a cubic yard?","A cubic yard is 27 cubic feet, so it equals about 13.5 bags of 2 cu ft or 9 bags of 3 cu ft."),
  ("How deep should mulch be?","Most landscape beds use 2–3 inches of mulch."),
  ("Should I buy bags or bulk mulch?","Bulk is often cheaper above 2–3 cubic yards; bags are convenient for small beds.")],
 "mulch")

# ---------------- BOARD FOOT ----------------
tool_page("board-foot-calculator",
 "Board Foot Calculator — Lumber Board Feet & Cost | JobsiteYard",
 "Free board foot and lumber calculator. Enter thickness, width, length and quantity to get total board feet and estimated lumber cost.",
 "Board Foot &amp; Lumber Calculator", "Total board feet and estimated cost for any lumber order.",
 calc_shell(
  '<h2>Lumber dimensions</h2><div class="fgrid">'
  + fld("b-t","Thickness","2","in") + fld("b-w","Width","6","in") + fld("b-l","Length","96","in")
  + fld("b-q","Quantity","10","",step="1") + fld("b-p","Price per board foot","4.50","$")
  + '</div><p class="hint">Hardwood is often sold by the board foot using nominal thickness.</p>',
  "Total board feet", "o-main", "bd ft",
  out("o-cost","Est. lumber cost") + out("o-lf","Total length"),
  "One board foot = 144 cubic inches (a 1 in. × 12 in. × 12 in. piece)."),
 '''<h2>How board feet are calculated</h2>
<p>A board foot is a volume: 144 cubic inches, equal to a board 1 inch thick, 12 inches wide and 1 foot long.</p>
<p class="formula">Board feet = thickness (in.) × width (in.) × length (in.) ÷ 144 × quantity</p>
<h2>Board feet for common boards (8 ft long)</h2>
<table><thead><tr><th>Nominal size</th><th>Board feet per 8 ft board</th></tr></thead><tbody><tr><td>1 × 6</td><td>4.00</td></tr><tr><td>1 × 8</td><td>5.33</td></tr><tr><td>2 × 4</td><td>5.33</td></tr><tr><td>2 × 6</td><td>8.00</td></tr><tr><td>4 × 4</td><td>10.67</td></tr></tbody></table>''',
 [("What is a board foot?","A board foot is 144 cubic inches of wood — for example a piece 1 inch thick, 12 inches wide and 12 inches long."),
  ("How do I calculate board feet for multiple boards?","Calculate board feet for one board and multiply by the quantity."),
  ("Should I use nominal or actual dimensions?","Hardwood is commonly tallied by nominal (rough) thickness; check how your supplier measures.")],
 "boardfoot")

# ---------------- STAIRS ----------------
tool_page("stair-calculator",
 "Stair Stringer Calculator — Risers, Run & Length | JobsiteYard",
 "Free stair stringer calculator. Enter total rise and target riser and tread to get step count, exact riser height, total run and stringer length.",
 "Stair Stringer Calculator", "Step count, exact riser height, total run and stringer length.",
 calc_shell(
  '<h2>Stair measurements</h2><div class="fgrid">'
  + fld("s-rise","Total rise (floor to floor)","105","in") + fld("s-riser","Target riser height","7.5","in") + fld("s-tread","Tread depth","10","in")
  + '</div><p class="hint">Total rise is the vertical distance from finished floor to finished floor.</p>',
  "Risers", "o-main", "steps",
  out("o-riser","Exact riser height") + out("o-treads","Treads") + out("o-run","Total run") + out("o-stringer","Stringer length") + out("o-angle","Stair angle", True),
  "Assumes the top floor acts as the last step, so treads = risers − 1. Verify with local code.",
  '<p class="warn" id="o-warn"></p>'),
 '''<h2>How the stair calculator works</h2>
<p>Divide the total rise by your target riser height and round to the nearest whole number of risers. Then divide the total rise by that count to get the exact riser height, so every step is equal.</p>
<p class="formula">Risers = round(total rise ÷ target riser)<br>Exact riser = total rise ÷ risers<br>Total run = (risers − 1) × tread depth<br>Stringer length = √(total rise² + total run²)</p>
<h2>IRC residential stair limits</h2>
<table><thead><tr><th>Item</th><th>IRC limit</th></tr></thead><tbody><tr><td>Maximum riser height</td><td>7¾ in.</td></tr><tr><td>Minimum tread depth</td><td>10 in.</td></tr><tr><td>Riser variation within a flight</td><td>No more than ⅜ in.</td></tr></tbody></table>
<p>Local amendments may differ; always confirm with your building department.</p>''',
 [("How many steps do I need for 105 inches of rise?","105 ÷ 7.5 = 14 risers, each exactly 7.5 inches, with 13 treads."),
  ("How long should a stair stringer be?","The stringer length is the diagonal from the bottom to the top of the stair: square root of total rise squared plus total run squared."),
  ("Why is the number of treads one less than risers?","When the upper floor serves as the top step, a straight flight has one fewer tread than risers.")],
 "stairs")

# ---------------- DIRT ----------------
tool_page("dirt-calculator",
 "Dirt & Fill Calculator — Cubic Yards, Tons & Truck Loads | JobsiteYard",
 "Free dirt and fill calculator for excavation and backfill. Get cubic yards, tons and dump-truck loads with swell and shrinkage factors.",
 "Dirt &amp; Fill Calculator", "Excavation and fill volumes with swell and shrinkage — yards, tons and truck loads.",
 calc_shell(
  '<h2>Excavation or fill</h2><div class="tabs" role="tablist" aria-label="Mode"><button type="button" role="tab" data-mode="excavation" aria-selected="true">Excavation (haul off)</button><button type="button" role="tab" data-mode="fill" aria-selected="false">Fill (backfill)</button></div><div class="fgrid">'
  + fld("d-l","Length","30","ft") + fld("d-w","Width","20","ft") + fld("d-d","Depth","24","in")
  + fld("d-factor","Swell","25","%",extra='').replace('<label for="d-factor">Swell</label>','<label for="d-factor" id="d-factor-l">Swell</label>')
  + fld("d-swell","Swell of delivered fill","20","%",extra='id="d-swell-wrap" hidden')
  + fld("d-dens","Soil density (bank)","1.3","t/yd³") + fld("d-truck","Truck capacity (loose)","12","cu yd")
  + '</div>',
  "Loose volume to haul", "o-main", "cu yd",
  out("o-bank","Bank (in-ground) volume", lid="o-bank-l") + out("o-needed","Bank yards removed", lid="o-needed-l") + out("o-tons","Weight (tons)") + out("o-loads","Dump-truck loads"),
  "Swell and shrinkage vary with soil type and moisture. Typical swell is about 20–30% for common earth; confirm with your hauler."),
 '''<h2>How the dirt calculator works</h2>
<p>Soil changes volume when it is dug up or compacted. In-ground (bank) soil swells when excavated, and fill shrinks when compacted. The calculator accounts for both so truck counts are realistic.</p>
<p class="formula">Bank cubic yards = length × width × depth (ft) ÷ 27<br>Excavation: loose yards = bank yards × (1 + swell %)<br>Fill: bank yards to buy = compacted yards ÷ (1 − shrinkage %)<br>Loads = loose yards ÷ truck capacity</p>
<h2>Excavation vs. fill</h2>
<p><strong>Excavation</strong> starts from the hole you dig and estimates the loose soil you must haul away. <strong>Fill</strong> starts from the compacted volume you need and estimates how much bank material to buy, plus the loose volume delivered.</p>''',
 [("What is swell in excavation?","Swell is the increase in soil volume when it is dug from its compacted in-ground state. Common earth often swells around 25%."),
  ("How many cubic yards does a dump truck hold?","It depends on the truck; many tandem dump trucks carry roughly 10–16 loose cubic yards. Enter your hauler's capacity."),
  ("How do I convert cubic yards of dirt to tons?","Multiply cubic yards by the soil density in tons per cubic yard. A common estimate for soil is about 1.2–1.4 tons per bank cubic yard.")],
 "dirt")
print("calc pages ok")

# ---------------- SOLAR ----------------
SOLAR = [{"name":"EcoFlow DELTA 2","brand":"EcoFlow","wh":1024,"w":1800,"surge":2700,"url":"https://www.ecoflow.com/us/delta-2-portable-power-station"},{"name":"Jackery Explorer 1000 v2","brand":"Jackery","wh":1070,"w":1500,"surge":3000,"url":"https://www.jackery.com/products/jackery-explorer-1000-v2"},{"name":"Anker SOLIX C1000 Gen 2","brand":"Anker SOLIX","wh":1024,"w":2000,"surge":3000,"url":"https://www.ankersolix.com/products/c1000-gen2"},{"name":"BLUETTI AC180","brand":"BLUETTI","wh":1152,"w":1800,"surge":2700,"url":"https://www.bluettipower.com/products/ac180"},{"name":"Jackery Explorer 2000 v2","brand":"Jackery","wh":2042,"w":2200,"surge":4400,"url":"https://www.jackery.com/products/jackery-explorer-2000-v2"},{"name":"BLUETTI AC200L","brand":"BLUETTI","wh":2048,"w":2400,"surge":3600,"url":"https://www.bluettipower.com/products/ac200l-portable-power-station"},{"name":"Anker SOLIX F3800 Plus","brand":"Anker SOLIX","wh":3840,"w":6000,"surge":9000,"url":"https://www.ankersolix.com/products/f3800-plus"},{"name":"EcoFlow DELTA Pro 3","brand":"EcoFlow","wh":4096,"w":4000,"surge":8000,"url":"https://www.ecoflow.com/us/delta-pro-3-portable-power-station"}]
def pick_row(name, w, h, on=False, note=""):
    c = " checked" if on else ""
    n = f"<small>{note}</small>" if note else ""
    return f'<label class="pick{" on" if on else ""}"><input type="checkbox"{c}><span class="nm">{name}{n}</span><input type="number" data-w inputmode="decimal" min="0" value="{w}" aria-label="{name} watts"><input type="number" data-h inputmode="decimal" min="0" step="0.5" value="{h}" aria-label="{name} hours"></label>'

solar_rows = "".join([
 pick_row("LED work light", 60, 8, True),
 pick_row("Phone / tablet charging", 20, 3, True),
 pick_row("Laptop", 60, 4),
 pick_row("Jobsite radio", 30, 6),
 pick_row("Cordless tool battery charger", 100, 2),
 pick_row("Circular saw (corded)", 1400, 0.5),
 pick_row("Rotary hammer", 800, 0.5),
 pick_row("Air compressor (small)", 1200, 0.5),
 pick_row("Refrigerator (average draw)", 150, 8),
 pick_row("Box fan", 75, 8),
 pick_row("CPAP (no humidifier)", 40, 8),
 pick_row("Wi-Fi router", 15, 8),
])
spec_rows = "".join(f'<tr><td>{m["name"]}</td><td>{m["wh"]:,} Wh</td><td>{m["w"]:,} W</td><td>{m["surge"]:,} W</td></tr>' for m in SOLAR)
tool_page("solar-generator-picker",
 "Solar Generator Picker — Size a Portable Power Station | JobsiteYard",
 "Pick the tools and appliances you need to run and for how long. The solar generator picker estimates watt-hours and recommends a portable power station size, comparing EcoFlow, Jackery, BLUETTI and Anker SOLIX models.",
 "Solar Generator Picker", "Choose your loads and hours — get the right watt-hour tier and matching power stations.",
 f'''<div class="calc" id="calc">
<div class="calc-in"><h2>What do you need to run?</h2>
<div class="pick-list"><div class="pick" style="border:0;background:transparent;padding:0 12px;cursor:default"><span></span><span class="u">Device</span><span class="u">Watts</span><span class="u">Hours</span></div>{solar_rows}</div>
<p class="hint">Wattages are typical defaults — edit them to match your equipment labels. Hours are total runtime per device.</p></div>
<div class="calc-out" aria-live="polite"><p class="lbl">Recommended capacity</p><p class="big"><span id="o-main">—</span><small>Wh</small></p>
<div class="outs">{out("o-use","Energy used")}{out("o-peak","Peak load (all at once)")}<div class="out wide"><small>Size tier</small><strong id="o-tier">—</strong></div></div>
<div class="models" id="models"></div>
<p class="note">Recommended capacity = energy used ÷ 0.85 to allow for inverter losses. A unit must also have enough AC output for your peak load. Specs are manufacturer-rated figures and can change.</p>
<p class="disclosure" style="background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.18);color:#CBD5E1">Links go to official brand pages. Some may become affiliate links; we may earn a commission at no extra cost to you.</p>
</div></div>
<script type="application/json" id="solar-models">{json.dumps(SOLAR)}</script>''',
 f'''<h2>How the solar generator picker works</h2>
<p>Add up the watt-hours each device uses (watts × hours), then divide by about 0.85 because inverters lose some energy converting battery DC to AC. The picker also checks that the power station's continuous AC output can handle your largest combined load.</p>
<p class="formula">Energy used (Wh) = Σ watts × hours<br>Recommended capacity (Wh) = energy used ÷ 0.85</p>
<h2>Model specs compared</h2>
<table><thead><tr><th>Model</th><th>Capacity</th><th>AC output</th><th>Surge</th></tr></thead><tbody>{spec_rows}</tbody></table>
<p>Figures are manufacturer-rated capacities and outputs as published for each model. Surge handling methods differ by brand (some use a boost or lifting mode), so check the product page for motor-starting loads.</p>''',
 [("How do I size a solar generator?","Add up watts × hours for everything you want to run, then add roughly 15–20% for inverter losses. Make sure the unit's continuous output exceeds your peak load."),
  ("What is the difference between Wh and W?","Watt-hours (Wh) measure stored energy — how long it runs. Watts (W) measure output power — what it can run at once."),
  ("Can a power station run a circular saw?","Only if its continuous output (and surge rating for startup) exceeds the saw's draw. Corded saws often draw 1,200–1,800 W.")],
 "solar")

# ---------------- SOFTWARE ----------------
SW = [
 dict(name="Housecall Pro", url="https://www.housecallpro.com/", why="Field-service platform for home-service businesses covering scheduling, dispatch, estimates, invoicing and payments.",
      crew={"solo":2,"small":3,"mid":2,"large":1}, need={"schedule":3,"invoice":3,"allinone":2,"mobile":2}, trade={}),
 dict(name="Jobber", url="https://www.getjobber.com/", why="Operations software for home and commercial service businesses: quoting, scheduling, invoicing and client management.",
      crew={"solo":3,"small":3,"mid":2,"large":1}, need={"schedule":2,"invoice":3,"allinone":1,"mobile":3}, trade={}),
 dict(name="ServiceTitan", url="https://www.servicetitan.com/", why="End-to-end software built for larger residential and commercial trade contractors, with dispatch, reporting and marketing tools.",
      crew={"solo":0,"small":1,"mid":3,"large":4}, need={"schedule":2,"invoice":1,"allinone":4,"mobile":1}, trade={"hvac":1,"plumbing":1,"electrical":1}),
 dict(name="Workiz", url="https://www.workiz.com/", why="Field-service management for service businesses with scheduling, dispatch, invoicing and built-in phone tools.",
      crew={"solo":2,"small":3,"mid":2,"large":1}, need={"schedule":3,"invoice":2,"allinone":2,"mobile":2}, trade={}),
]
def ch(key, opts):
    return f'<div class="choice-group"><span class="lbl">{key[1]}</span><div class="choices" data-key="{key[0]}">' + "".join(f'<button type="button" data-val="{v}" aria-pressed="false">{n}</button>' for v,n in opts) + '</div></div>'
tool_page("trade-software-matcher",
 "Trade Software Matcher — Compare Field Service Software | JobsiteYard",
 "Answer 3 quick questions about your trade, crew size and top need to compare Housecall Pro, Jobber, ServiceTitan and Workiz for your contracting business.",
 "Trade Software Matcher", "Three quick questions. A clear side-by-side of field-service software.",
 f'''<div class="calc" id="calc">
<div class="calc-in"><h2>Tell us about your business</h2>
{ch(("trade","1 · Your trade"),[("hvac","HVAC"),("plumbing","Plumbing"),("electrical","Electrical"),("cleaning","Cleaning"),("landscaping","Landscaping"),("gc","General contractor"),("other","Other")])}
{ch(("crew","2 · Crew size"),[("solo","Just me"),("small","2–5"),("mid","6–20"),("large","20+")])}
{ch(("need","3 · Top need"),[("schedule","Scheduling & dispatch"),("invoice","Quoting & invoicing"),("allinone","All-in-one for a growing team"),("mobile","Simple mobile jobs")])}
<p class="hint">Your answers stay on your device.</p></div>
<div class="calc-out" aria-live="polite"><p class="lbl">Top match</p><p class="big" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><span id="o-main-name">Answer all 3 questions</span></p>
<div class="models" id="models"></div>
<p class="note">Matches are a guide based on typical fit by team size and primary need — not reviews or rankings. Pricing and features change; check each provider's site.</p>
<p class="disclosure" style="background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.18);color:#CBD5E1">Links go to official product sites. Some may become affiliate links; we may earn a commission at no extra cost to you.</p>
</div></div>
<script type="application/json" id="sw-data">{json.dumps(SW)}</script>''',
 '''<h2>How the matcher works</h2>
<p>The matcher scores each platform against your crew size and top need, with a small adjustment for trade. Larger teams that want an all-in-one system tend to be pointed toward ServiceTitan; solo operators and small crews focused on quoting, invoicing or simple mobile workflows tend to be pointed toward Jobber, Housecall Pro or Workiz.</p>
<h2>The platforms compared</h2>
<table><thead><tr><th>Platform</th><th>What it is</th></tr></thead><tbody>
<tr><td>Housecall Pro</td><td>Field-service management for home-service pros: scheduling, dispatch, estimates, invoicing and payments.</td></tr>
<tr><td>Jobber</td><td>Quoting, scheduling, invoicing and client management for home and commercial service businesses.</td></tr>
<tr><td>ServiceTitan</td><td>End-to-end software for residential and commercial trade contractors, commonly used by larger teams.</td></tr>
<tr><td>Workiz</td><td>Field-service management with scheduling, dispatch, invoicing and built-in communication tools.</td></tr>
</tbody></table>''',
 [("Which field-service software is best for a solo contractor?","It depends on your workflow. Solo operators often prioritize simple quoting, invoicing and mobile scheduling. Use the matcher, then try free trials offered by the providers."),
  ("Does the matcher show pricing?","No. Pricing changes often and depends on plan and team size, so we link to each provider's official site for current pricing."),
  ("Are these reviews?","No. The matcher is a fit guide based on your answers, not user reviews or ratings.")],
 "software")

# ---------------- PRIVACY ----------------
p = "../"
priv = f'''{header(p)}
<main id="main">
<section class="page-hero"><div class="wrap"><h1>Privacy Policy</h1><p>Last updated: December 28, 2026</p></div></section>
<div class="wrap legal-body">
<p>JobsiteYard ("we", "us") provides free jobsite calculators and pickers on the web and in our mobile apps. This policy explains what information is handled when you use them.</p>
<h2>Calculations stay on your device</h2>
<p>Every calculator and picker runs entirely in your browser or app. The measurements and answers you enter are not sent to us or stored on our servers.</p>
<h2>Information we collect</h2>
<p>We do not require accounts and do not ask for personal information to use the tools. Like most websites, our hosting provider (GitHub Pages) may process technical data such as IP address and browser type in server logs to deliver and secure the site.</p>
<h2>Advertising and analytics</h2>
<p>If we add advertising (such as Google AdSense on the web or Google AdMob in the apps) or analytics, those services may use cookies or device identifiers to serve and measure ads. Where required, we will ask for consent and update this policy before enabling them.</p>
<h2>Affiliate links</h2>
<p>Some links to product and software providers may be affiliate links. If you click one and make a purchase, we may earn a commission at no extra cost to you. The destination site's own privacy policy applies once you leave JobsiteYard.</p>
<h2>Mobile apps</h2>
<p>The JobsiteYard apps bundle the same tools and work offline. The apps do not request access to your contacts, location, camera or microphone.</p>
<h2>Children</h2>
<p>JobsiteYard is intended for contractors, tradespeople and adult DIY users and is not directed to children under 13.</p>
<h2>Changes</h2>
<p>We may update this policy as the site and apps evolve. The date above shows the latest revision.</p>
<h2>Contact</h2>
<p>Questions about this policy can be sent to privacy@jobsiteyard.com once the domain is active.</p>
</div>
</main>
{footer(p)}'''
page("privacy/", "Privacy Policy | JobsiteYard", "How JobsiteYard handles information: calculations stay on your device, no accounts required.", priv, p, None, ' class="legal-page" data-depth="1"')

nf = f'''{header("")}
<main id="main"><section class="page-hero" style="min-height:70vh"><div class="wrap"><h1>Page not found</h1><p>That page doesn't exist. <a href="./" style="color:#FBBF24">Go to the calculators</a>.</p></div></section></main>
{footer("")}'''
open(os.path.join(ROOT, "404.html"), "w").write(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | JobsiteYard</title><meta name="robots" content="noindex"><link rel="stylesheet" href="assets/styles.css?v={V}"></head><body>{nf}</body></html>''')
print("pickers + privacy ok")
