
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
  + sel("c-price","Ready-mix price per cu yd",[("160","$160"),("140","$140"),("180","$180"),("200","$200")])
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
