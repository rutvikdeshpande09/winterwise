# WinterWise

A calm winter safety plan for people in cancer treatment. Pick your side effects, share a
location, and get a **GO / CAUTION / STAY IN** status, a short checklist and the best hour
to go outside, all based on live local weather.

Built for the CodeTheCure Winter Hackathon, **Patient Experience & Support** track.

**Live demo:** https://winterwise2026.vercel.app

> **Not medical advice. Contact your care team.** All tips are general and conservative. 25 of
> 30 were compared with the public pages they cite; 5 are still `TODO-VERIFY` and none has been
> reviewed by a clinician (see the end of this file).

## Setup

```bash
npm install
npm run dev                  # http://localhost:3000
npm run build && npm start   # production check
npm run lint
npm test                     # Vitest: rules engine, share link, units, week outlook
```

Node 20+. No API keys, no database, no auth. Pushes to `main` auto-deploy on Vercel.

## Screenshots

Screenshots use simulated weather so all three states can be shown.

| CAUTION | GO | STAY IN |
|---|---|---|
| ![CAUTION](docs/gallery/1-caution.png) | ![GO](docs/gallery/2-go.png) | ![STAY IN](docs/gallery/3-stay-in.png) |

| Landing | Your plan | Day and week |
|---|---|---|
| ![Landing](docs/gallery/4-landing.png) | ![Your plan](docs/gallery/5-your-plan.png) | ![Day and week](docs/gallery/6-day-and-week.png) |

## How it works

1. **Onboarding.** Six checkboxes: cold sensitivity, numbness/neuropathy, weakened immune
   system, dry/fragile skin, hair loss, fatigue/dizziness. Saved in `localStorage`.
2. **Location.** Browser geolocation, or city search via the Open-Meteo geocoding API.
3. **Weather.** Open-Meteo forecast: temperature, feels-like, wind, precipitation, weather
   code, day/night and seven days of hourly points. Rules use metric units; the UI shows °F/mph or
   °C/km/h (toggle, saved on the device).
4. **Rules engine.** `data/rules.json` holds `{sideEffect, condition, severity, tip, source}`
   (plus an `id` and a `verify: "TODO-VERIFY"` marker). `lib/rules.ts` keeps the rules that
   match the profile and the weather. Any `stay` hit gives **STAY IN**, any `caution` gives
   **CAUTION**, otherwise **GO**. The top 3 to 5 tips, most serious first, form the checklist.
5. **Best hour.** The same rules are run on every hourly forecast point between 8am and 6pm
   for the rest of today. The lowest-discomfort hour wins.
6. **Caregiver share.** `/share?d=<token>` is a read-only page. The token is generated in
   your browser and contains only the status, the checklist wording and the time: no side
   effects, no location, no name. It is a query string so redirects and chat apps keep it.
   (Older `#token` links still open.)
7. **Explore the day.** A scrubber, a 24-hour chart, a morning-to-night timeline and a week-ahead
   view all re-run the same rules on each hour. "Why this status?" lists the rules that fired.
   The plan can be printed as a one-page PDF. The last forecast is cached for offline use.
8. **Privacy.** Profile, place and ticked items live only in this browser. The only network
   calls are to Open-Meteo: coordinates for weather, a typed city name for search.

## Design and 3D

See [`docs/design-system.md`](docs/design-system.md). Arctic frosted-glass look, Outfit and
Atkinson Hyperlegible, 18px+ body, AA contrast, mobile-first.

The background is a real-time 3D scene (three.js) built from code, with no external 3D assets:
a procedural snowy forest with dunes, pines, aurora and GPU snowfall. It is driven by the data.

- The horizon, aurora and glints tint **green / amber / rose** to match GO / CAUTION / STAY IN.
- Snow density follows precipitation and snow codes, drift follows wind speed, fog follows
  fog codes.
- The camera responds to the pointer and dollies in as you scroll. Cards tilt toward the mouse.
- The status word decodes into place. Screen readers get the real text immediately.

Safeguards: the scene loads after first paint and compiles shaders asynchronously. It falls back
to light 2D canvas snow when WebGL is missing or only software-rendered (no real GPU), and renders a single
still frame when `prefers-reduced-motion` is on. A darker glass layer and a scroll-driven scrim keep
text contrast at AA over the scene. Append `?force3d=1` to force 3D on software GL (testing only).

Trees are built in code (`components/treeGeometry.ts`): a trunk plus rings of drooping, jagged
branches, with snow on upward-facing surfaces, swaying in a vertex shader. Phones get a lighter scene.
A 3D on/off switch and an optional Web Audio wind sound are in the header.

Measured with Lighthouse on a local production build with a real GPU: desktop and mobile Performance 100,
Accessibility, Best Practices and SEO 100 (landing page, Dec 26 2026 run).

## Editing the tips

Edit `data/rules.json`. Conditions are lists of clauses that must all match, for example
`{"metric":"feelsC","op":"<=","value":-12}`. Metrics: `feelsC tempC windKmh precipMm snow
freezingPrecip fog storm isDay`. Tips must not name a diagnosis, because caregivers see the
checklist wording.

## Tip verification status

`data/rules.json` has 30 rules. Each has `verify: "SOURCE-CHECKED"` or `"TODO-VERIFY"`, and checked ones carry
`sourceUrl`, `sourceTitle` and, when the page shows a date, `sourceReviewed`. `moreSources` lists a second page when one does
not cover the whole tip. Tips paraphrase their sources; they are not copied.

**SOURCE-CHECKED (25)**, compared with the public pages they link to:
- OncoLink: `neuro-cold`, `cold-caution`, `immune-care`, `immune-crowds`, `skin-cold`, `hair-cold`, `fatigue-snow`
- National Cancer Institute: `neuro-snow`
- CDC: `any-extreme-cold`, `any-very-cold`, `any-cold`, `base-layers`, `base-tell`, `immune-wet`, `cold-wind`, `any-snow-ice`, `cold-stay`
- National Weather Service: `any-storm`, `base-water`, `skin-wind` (with NCI)
- Memorial Sloan Kettering: `fatigue-ice`, `fatigue-cold`
- Wilmot Cancer Institute: `neuro-stay` (with CDC)
- Northwestern Medicine: `neuro-ice`
- Roswell Park: `immune-skin-check` (with OncoLink)

The last ten were compared on Dec 25, 2026 by Claude (AI), then checked by the author. Each `note` in `data/rules.json`
says what the page does not support.

Triggers (the temperatures, wind speeds and so on) are the app's own choices, not from any source.
`cold-caution` cites a page last reviewed in 2005. A source supports the advice only, and no tip is
reviewed by a clinician.

**Reviewer feedback (Dec 21, 2026).** Bhavesh Adivi, CTO of CodeTheCure, looked over the first 28 tips and
gave permission to be named. He marked 26 as fine and found two cut-offs too mild: `base-tell` (41°F)
and `base-water` (59°F). Both now trigger at 32°F (0°C). He also suggested a hydration reminder for dry
winter air and a note to watch for skin cracking or infection signs when the immune system is weakened.
Both were added as `any-hydrate` and `immune-skin-check`, marked TODO-VERIFY. Public pages were later found for `immune-skin-check`; `any-hydrate` is still unverified. This was not a clinical review.

**TODO-VERIFY (5)**: `immune-cold` and `any-hydrate` are only partly supported by the pages we found.
`any-wind` and `hair-wind` were reworded to match the pages we found, but are not marked as checked yet.
`fatigue-fog` has no source; the fog pages we found are about driving.

A printable review sheet for clinicians is in `docs/WinterWise-tip-review-sheet.pdf`
(rebuild with `python3 scripts/review_sheet.py out.html`).

Thresholds, wording and attributions must be reviewed by a clinician before any real-world use.
