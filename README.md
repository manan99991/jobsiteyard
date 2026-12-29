# JobsiteYard

Free contractor & jobsite calculators — website + iOS/Android app (Capacitor).

- Preview: https://manan99991.github.io/jobsiteyard/
- Tools: Concrete, Gravel, Asphalt, Roof Pitch & Rafter, Mulch, Board Foot & Lumber, Stair Stringer, Dirt & Fill, Solar Generator Picker, Trade Software Matcher.
- Public website: `www/` (GitHub Pages publishes `docs/`). Do not point the native apps at these HTML pages.
- Native app UI: Vite + TypeScript SPA in `app/`, built to `app-dist/`. Capacitor `webDir` is `app-dist`.
- Mobile launch steps: see `MOBILE_LAUNCH.md`.

## App development

```bash
npm install
npm run build:app          # writes app-dist/
npm test                   # unit tests + Playwright phone viewports
npx cap sync               # copy app-dist into android/ and ios/
```


## Over-the-air (OTA) updates

Since 1.3.0 the iOS and Android apps can receive web-bundle updates (JavaScript, HTML, CSS, images,
fonts) without a new store review. Native changes (plugins, permissions, native code) still need a
store release.

**How it works**

- Native side: [`@capgo/capacitor-updater`](https://github.com/Cap-go/capacitor-updater) (MPL-2.0, free, open source) in **manual / self-hosted mode**
  (`autoUpdate: false`, `updateUrl`, `statsUrl` and `channelUrl` empty), so the app never talks to
  Capgo's cloud or any paid service. Bundles and the manifest are served by GitHub Pages from `docs/ota/`
  at https://jobsiteyard.com/ota/.
- App side: `app/src/native/ota.ts` calls `notifyAppReady()` at startup, then fetches
  `https://jobsiteyard.com/ota/manifest.json` (on launch and whenever the app returns to the foreground,
  at most once a minute). The decision logic is in `app/src/native/ota-core.ts` and is unit tested.
- The manifest looks like:

  ```json
  {
    "version": "1.3.0-ota.1",
    "url": "https://jobsiteyard.com/ota/bundles/jobsiteyard-1.3.0-ota.1.zip",
    "checksum": "<sha256 of the zip>",
    "minNativeVersion": "1.3.0",
    "nativeVersion": "1.3"
  }
  ```

- A bundle is installed only if all of these hold:
  - the manifest is valid and the zip URL is an https URL under `jobsiteyard.com/ota/`;
  - the installed native version is at least `minNativeVersion`;
  - the installed native version is on the same native line as `nativeVersion` (`"1.3"` matches 1.3.x,
    `"1.3.0"` matches only 1.3.0), so a bundle built against newer native plugins never lands on an older binary;
  - the bundle version is newer than the bundle currently running and is not older than the native version;
  - the bundle is not already queued, and it did not fail before.
- Version order: `1.3.0 < 1.3.0-ota.1 < 1.3.0-ota.2 < 1.3.1`.
- The native plugin downloads the zip over HTTPS and rejects it if its SHA-256 does not match `checksum`.
- The new bundle is queued with `next()`, so it is applied the next time the app goes to the background or
  is relaunched, never in the middle of someone's work.
- Rollback: if a new bundle does not call `notifyAppReady()` within 15 seconds (`appReadyTimeout`), the
  plugin automatically returns to the previous good bundle (or the built-in one). Failed bundles are kept
  marked as failed (`autoDeleteFailed: false`) and are never retried.
- When a newer native build is installed from the store, downloaded bundles are cleared
  (`resetWhenUpdate: true`) and the app starts from the bundle shipped in that build.
- Integrity relies on HTTPS plus the SHA-256 checksum from our own manifest. Capgo's optional RSA bundle
  signing needs its paid tooling workflow, so it is not used.
- Hidden diagnostics: in Settings, tap the version number 5 times to see the native version, the running
  bundle, any queued bundle and the result of the last update check.

**Publishing an OTA update (one command, from `main`)**

```bash
# 1. Make the web change (app/...), and set APP_VERSION in app/src/native/bridge.ts to the bundle version
#    so Settings shows it, e.g. 1.3.0-ota.1
git checkout main && git pull
# 2. Build, test, zip, checksum, write docs/ota/manifest.json, commit and push (GitHub Pages deploys it)
scripts/ota-release.sh 1.3.0-ota.1 --publish
# 3. Check it is live
curl -s "https://jobsiteyard.com/ota/manifest.json?t=$(date +%s)"
```

Options: `--native 1.3` (native line, default: major.minor of package.json), `--min-native 1.3.0`,
`--notes "..."`. Without `--publish` the script only writes the files.

To pull a bad OTA bundle, publish a newer bundle version with the fixed code (devices never downgrade).
If the bad bundle crashes at startup, the automatic rollback already protects users.

**Store rules**

OTA bundles may only change interpreted web code and assets. They must not change native code, and must
not change the app's primary purpose (contractor and jobsite calculators). This keeps updates within
Apple Developer Program License Agreement 3.3.1(B) / App Store Review Guideline 4.7 and 2.5.2 (interpreted
code downloaded into the existing WebView is allowed) and Google Play's Device and Network Abuse policy
(JavaScript in a WebView is exempt). Anything that needs a native change ships as a normal store release.
While a build is in store review, do not publish an OTA bundle that changes what reviewers see.
