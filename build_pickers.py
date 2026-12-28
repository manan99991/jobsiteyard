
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
<p>The matcher scores each platform against your crew size and top need. Larger teams that want an all-in-one system tend to be pointed toward ServiceTitan; solo operators and small crews focused on quoting, invoicing or simple mobile workflows tend to be pointed toward Jobber, Housecall Pro or Workiz.</p>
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
