# JobsiteYard — Store Listing Kit

Ready-to-paste copy and assets for **Google Play Console** and **App Store Connect**.
Developer account for both stores: `manan.qatester@gmail.com`
App ID / bundle ID: `com.jobsiteyard.app` · Version 1.0.0 (Android versionCode 1, iOS build 1)

> Before submitting: the privacy policy URL `https://jobsiteyard.com/privacy/` only works after `jobsiteyard.com` is registered and pointed at GitHub Pages. Until then the same page is live at https://manan99991.github.io/jobsiteyard/privacy/. Both stores reject a privacy URL that does not load, and `support@jobsiteyard.com` needs email forwarding on the domain.

## Assets in this folder

| File | Use |
|---|---|
| `play-store-icon-512.png` | Google Play app icon, 512×512, 32-bit PNG (no alpha) |
| `play-store-feature-graphic-1024x500.png` | Google Play feature graphic, 1024×500, no alpha |
| `screenshots/01-android-concrete-1080x1920.png` … `08-android-solar-1080x1920.png` | Google Play phone screenshots (1080×1920) |
| `screenshots/01-androidtab-concrete-1536x2048.png` … `08-androidtab-solar-1536x2048.png` | Google Play 7" and 10" tablet screenshots (1536×2048) |
| `screenshots/01-iphone-concrete-1290x2796.png` … `08-iphone-solar-1290x2796.png` | App Store 6.7"/6.9" iPhone screenshots (1290×2796) |
| `screenshots/01-ipad-concrete-2048x2732.png` … `08-ipad-solar-2048x2732.png` | App Store 13" iPad screenshots (2048×2732) |
| `../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` | App Store icon 1024×1024 (already in the Xcode project) |

Screenshot order (all devices): Concrete · All 10 tools · Stair stringer · Roof pitch · Gravel · Dirt & fill · Board foot · Solar generator picker. Each shows the real app screen in a device frame under one benefit headline.

**Target search keywords:** construction calculator, concrete calculator, cement calculator, stair calculator, stair stringer calculator, roof pitch calculator, rafter calculator, gravel calculator, cubic yard calculator, dirt / fill calculator, mulch calculator, asphalt calculator, board foot / lumber calculator, solar generator calculator, contractor calculator app.

---

## Google Play Console

**App name** (max 30): `JobsiteYard: Construction Calc`

**Short description** (max 80):
```
Concrete, stair, roof pitch & gravel calculator for contractors. Works offline.
```

**Full description** (max 4000):
```
JobsiteYard is a free construction calculator app for contractors, builders and DIYers. Get concrete yards, gravel tons, stair stringer layouts, roof pitch and more in seconds, right on the jobsite, even with no signal.

10 TOOLS IN ONE APP

CONCRETE CALCULATOR
• Slabs, footings, columns/sonotubes and stairs
• Cubic yards and cubic feet, plus 80 lb and 60 lb bag counts
• Ready-mix cost estimate with a waste allowance

STAIR STRINGER CALCULATOR
• Step count and exact riser height from total rise
• Treads, total run, stringer length and stair angle

ROOF PITCH CALCULATOR
• Rise and run to roof pitch (X:12) and angle in degrees
• Common rafter length, rafter with overhang and roof area multiplier

GRAVEL CALCULATOR
• Cubic yards and tons of gravel, crushed stone or rock
• Driveways, pads and paths, with a compaction allowance

DIRT & FILL CALCULATOR
• Cubic yards, tons and dump-truck loads
• Swell and shrinkage factors for excavation and backfill

ASPHALT CALCULATOR
• Tons of hot-mix asphalt by area and thickness
• Typical cost range for driveways and parking lots

MULCH CALCULATOR
• Cubic yards of mulch for beds and landscaping
• How many 2 cu ft or 3 cu ft bags to buy

BOARD FOOT CALCULATOR
• Lumber board feet from thickness, width, length and quantity
• Estimated lumber cost and total linear feet

SOLAR GENERATOR PICKER
• Check the tools and devices you need to run, and for how long
• Get the watt-hours you need and a matching portable power station size

TRADE SOFTWARE MATCHER
• Answer 3 quick questions about your trade, crew size and top need
• Compare field service software side by side

BUILT FOR THE JOBSITE
• Works offline: every calculator is built into the app
• Results update instantly as you type
• No account and no sign-up
• Big, clear controls that are easy to use on the job

Made for concrete contractors, framers, roofers, landscapers, excavation and paving crews, remodelers, handymen and weekend DIY projects.

Download JobsiteYard and get your next material estimate in seconds.

Results are estimates for planning. Confirm quantities with your supplier and follow local building codes.

Questions or feedback: support@jobsiteyard.com
```

**Category:** Tools (alternative: Productivity)
**Tags:** Calculator, Construction
**Contact email:** `support@jobsiteyard.com`
**Website:** `https://jobsiteyard.com/`
**Privacy policy:** `https://jobsiteyard.com/privacy/`

### Data safety form
- Does your app collect or share any of the required user data types? **No**
- Is all of the user data collected by your app encrypted in transit? Not applicable (no data collected).
- Do you provide a way for users to request that their data is deleted? Not applicable (no data collected; no accounts).
- Result: listing shows **"No data collected"** and **"No data shared with third parties."**
- Notes: all calculations run on-device. The app bundles its pages and scripts; it does not require internet, has no analytics and no accounts; the native apps show Google AdMob banner ads (with UMP consent and, on iOS, App Tracking Transparency). Outbound links (for example product or software websites) open in the browser, and those sites have their own policies.

### Content rating (IARC questionnaire)
- Category: **Utility, Productivity, Communication, or Other**
- Violence, sexuality, profanity, controlled substances, gambling, user-generated content, user interaction/sharing, location sharing: **No** to all
- Digital purchases: **No**
- Expected rating: **Everyone** / PEGI 3

### Other App content declarations
- Ads: **No, my app does not contain ads** (change if AdMob is added later, and update the privacy policy).
- App access: **All functionality is available without special access** (no login).
- Target audience: **18 and over** (or 16+); not designed for children.
- News app: No. COVID-19 app: No. Government app: No. Financial features: none.
- Advertising ID: not used.

### Release
- Upload `dist-mobile/JobsiteYard-release-1.0.0.aab` (signed with the upload key; opt in to **Play App Signing**).
- Release name: `1.0.0 (1)`
- Release notes:
```
First release of JobsiteYard: 8 jobsite calculators, a solar generator picker and a trade software matcher. Works offline.
```

---

## App Store Connect

**Name** (max 30): `JobsiteYard: Construction Calc`
**Subtitle** (max 30): `Concrete, Stair & Roof Pitch`
**Bundle ID:** `com.jobsiteyard.app` · **SKU:** `jobsiteyard-ios-001`
**Primary language:** English (U.S.)
**Primary category:** Utilities · **Secondary category:** Productivity

**Promotional text** (max 170):
```
Free construction calculators for concrete, stairs, roof pitch, gravel, dirt and lumber. Instant answers on the jobsite — works offline, no sign-up.
```

**Description:** same text as the Google Play full description above.

Keywords skip words already in the name and subtitle (Apple indexes those automatically), so `concrete`, `stair`, `roof`, `pitch` and `construction` are covered without repeating them.

**Keywords** (max 100 characters, comma-separated, no spaces):
```
calculator,cement,gravel,stringer,rafter,cubic,yard,mulch,asphalt,dirt,fill,lumber,solar,contractor
```

**Support URL:** `https://jobsiteyard.com/support/`
**Marketing URL:** `https://jobsiteyard.com/`
**Privacy Policy URL:** `https://jobsiteyard.com/privacy/`
**Copyright:** `2026 JobsiteYard`

### App Privacy
- **Data collection: "No, we do not collect data from this app."** → privacy label shows **Data Not Collected**.
- Tracking: No.

### Age rating questionnaire
- All content questions (violence, sexual content, profanity, horror, drugs, gambling, contests, medical/treatment info): **None**
- Unrestricted web access: **No** (outbound links open in Safari; the app itself has no browser)
- Expected rating: **4+**

### Pricing and availability
- Price: Free. Availability: all territories (or as preferred).

### App Review notes
```
JobsiteYard is a free set of jobsite calculators and pickers for contractors and DIY users. All tools are bundled inside the app and run entirely on the device; no internet connection, account, or login is required, and no personal data is collected.

To review: open the app, tap any tool (for example Concrete Calculator), and enter dimensions — results update instantly. The Solar Generator Picker and Trade Software Matcher are listed on the home screen.

Some result screens include links to third-party product or software websites. These open in Safari and may be affiliate links in the future; no purchases happen inside the app.

Contact: support@jobsiteyard.com
```

**Sign-in required:** No.
**Export compliance:** the app uses no non-exempt encryption (only standard HTTPS if links are opened). `ITSAppUsesNonExemptEncryption = NO` can be added to Info.plist to skip the question.
