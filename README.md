# WinterWise

A calm winter safety plan for people in cancer treatment. Pick your side effects, share a
location, and get a **GO / CAUTION / STAY IN** status, a short checklist and the best hour
to go outside, all based on live local weather.

Built for the CodeTheCure Winter Hackathon, **Patient Experience & Support** track.

**Live demo:** https://winterwise-seven.vercel.app

> **Not medical advice. Contact your care team.** All tips are general and conservative, and
> are still marked `TODO-VERIFY` (see the end of this file).

## Setup

```bash
npm install
npm run dev                  # http://localhost:3000
npm run build && npm start   # production check
npm run lint
```

Node 20+. No API keys, no database, no auth. Pushes to `main` auto-deploy on Vercel.

## Screenshots

| Onboarding (mobile) | Dashboard (mobile) | Dashboard (desktop) |
|---|---|---|
| ![Onboarding](docs/screenshots/onboarding-mobile.png) | ![Dashboard on mobile](docs/screenshots/dashboard-mobile.png) | ![Dashboard on desktop](docs/screenshots/dashboard-desktop.png) |

## How it works

1. **Onboarding.** Six checkboxes: cold sensitivity, numbness/neuropathy, weakened immune
   system, dry/fragile skin, hair loss, fatigue/dizziness. Saved in `localStorage`.
2. **Location.** Browser geolocation, or city search via the Open-Meteo geocoding API.
3. **Weather.** Open-Meteo forecast: temperature, feels-like, wind, precipitation, weather
   code and 24 hourly points. Rules use metric units; the UI shows °C and °F.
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
7. **Privacy.** Profile, place and ticked items live only in this browser. The only network
   calls are to Open-Meteo: coordinates for weather, a typed city name for search.

## Design

See [`docs/design-system.md`](docs/design-system.md). Arctic frosted-glass look, Outfit and
Atkinson Hyperlegible, 18px+ body, AA contrast, `prefers-reduced-motion` respected, canvas
snow (no WebGL), mobile-first.

## Editing the tips

Edit `data/rules.json`. Conditions are lists of clauses that must all match, for example
`{"metric":"feelsC","op":"<=","value":-12}`. Metrics: `feelsC tempC windKmh precipMm snow
freezingPrecip fog storm isDay`. Tips must not name a diagnosis, because caregivers see the
checklist wording.

## TODO-VERIFY

Every tip in `data/rules.json` is `TODO-VERIFY`, and so are the `source` labels ("OncoLink" /
"Care team"). None has been checked against those sources or reviewed by a clinician.
Thresholds, wording and attributions must be reviewed before any real-world use.
