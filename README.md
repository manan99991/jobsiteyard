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
