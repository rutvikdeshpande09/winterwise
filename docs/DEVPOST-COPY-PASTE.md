# WinterWise: Devpost copy-paste sheet

Final text, in the order Devpost asks for it. Counts were measured in code on Dec 21, 2026.
Only four things are yours to fill in, marked **[YOU]**: Discord username, stream, video link, and (optionally) your own reason in Inspiration.

Deadline: **Jan 5, 2027, 9:00 PM PST.** Submit a day early.

---

## 1. General info

**Project name** (10/60)
```
WinterWise
```

**Elevator pitch** (198/200)
```
WinterWise turns live weather into a winter safety plan for people in cancer treatment. Pick your side effects, see GO, CAUTION or STAY IN over a live 3D snowfall, and find your best hour to go out.
```

---

## 2. Project story (paste into "About the project", Markdown)

```
## Inspiration
Winter is hard on everyone, but for someone in cancer treatment a walk to the car can mean numb fingers that cannot feel the cold, a tired body on an icy path, or skin that cracks in the wind. Weather apps tell you the temperature. They do not tell you what it means for *you*. We wanted a tool that answers one gentle question: "Is it okay for me to go out today, and how do I do it safely?"

## What it does
WinterWise turns your treatment side effects and the live local weather into a calm, personal winter plan.

- **Tell us about your winter.** Tick any of six side effects: cold sensitivity, numbness or neuropathy, a weakened immune system, dry or fragile skin, hair loss, fatigue or dizziness.
- **Share where you are.** Use your location or search for a city.
- **Get your status.** A large **GO / CAUTION / STAY IN** badge is the first thing you see, with a word, an icon and a sentence, never colour alone. Behind it, a real-time 3D snowy forest tints green, amber or rose to match, and the snowfall, wind, fog, daylight and aurora follow the live forecast. Move the pointer to look around, scroll to walk through the snow, click for a gust.
- **Scrub through time.** Drag a slider through the next 24 hours and the status, the scene and the checklist change with it. A 24-hour chart colours every hour by your status, a morning-to-night timeline summarizes the day, and a week-ahead view gives each day's status and best hour.
- **Understand it.** A "Why this status?" panel lists exactly which rules fired and why, in plain words.
- **Follow a short checklist.** Three to five general tips, most important first. Tips we have compared with a public page (OncoLink, NCI, CDC, the National Weather Service or a cancer center) link to it.
- **Find the best hour.** We score each hour from 8am to 6pm and suggest the gentlest window.
- **Keep a caregiver in the loop.** One tap makes a read-only link with only the status and the checklist. No health details, no location.
- **Bring it to an appointment.** Print or save a one-page plan as a PDF.
- **Make it yours.** Switch between °F/mph and °C/km/h, turn the 3D scene off, or add an optional wind sound. It works offline from the last saved forecast and can be installed like an app.

## How we built it
- **Next.js (App Router), TypeScript, Tailwind CSS and three.js**, deployed on **Vercel** with automatic deploys from GitHub.
- **Open-Meteo** for the forecast and city search. No API key and no account.
- **A data-driven rules engine.** All rules live in `data/rules.json` as `{sideEffect, condition, severity, tip, source}`. The engine keeps the rules that match the person and the weather. Any "stay" rule gives STAY IN, any "caution" rule gives CAUTION, otherwise GO. Because the rules are data, a clinician can review and edit them without reading code. The same engine scores every hour for the best-hour card, the chart and the week view, and powers the "Why this status?" panel.
- **A procedural 3D scene with no external assets.** Terrain is generated from layered noise with a fine snow-grain normal map. Each conifer is built in code from a trunk and rings of drooping, jagged branches, with snow settling on every upward-facing surface, and sways in a vertex shader. Snow is 16,000 GPU particles with wind, gusts and turbulence. The sky, moon, aurora and haze are custom GLSL. The scene is lighter on phones, loads after first paint, and falls back to light 2D snow where there is no real GPU.
- **Privacy by design.** No database and no login. Side effects, place, units and checklist progress stay in `localStorage`. The caregiver link carries only the status, the checklist text and a time.
- **Accessibility first.** 18px+ body text, AA contrast, 56px touch targets, visible focus, labelled inputs, a live status region, and reduced-motion support.
- **Tested and hardened.** A Vitest suite covers the rules engine, the week outlook, the share-link round trip and unit conversion. The share link is strictly validated, and every page sends security headers.

## Challenges we ran into
- **Saying something useful without giving medical advice.** We kept tips general and conservative, labelled the app "Not medical advice", and marked each tip as either compared with a public page it links to or still needing verification, instead of presenting anything as fact. We removed tips we could not support.
- **Sharing without leaking.** A caregiver link must not reveal a diagnosis, so tips use neutral action language and the link holds only the status, checklist and time. Our first version put it in the URL fragment and some apps dropped it, so we moved it to a query string and re-tested.
- **Real 3D without hurting readability or speed.** Realistic trees, snow and sky had to stay readable behind text and fast on phones. We darken the glass and scene on scroll, build the scene in stages, compile shaders asynchronously, cap the frame rate and use a lighter scene on phones.
- **Designing for tired, cold-numb and low-vision users.** That meant big type and targets, calm motion, and a status readable at a glance.

## Accomplishments that we're proud of
- A deployed prototype with live data, an interactive 3D scene driven by real conditions, and a read-only caregiver view.
- A rules engine a clinician can actually review, because it is one JSON file, and it can explain every answer.
- In local Lighthouse runs on a production build: desktop Performance 100; mobile Performance 97 to 98; Accessibility, Best Practices and SEO 100.

## Review
Bhavesh Adivi, CTO of CodeTheCure, looked over the first 28 tips and agreed to be named. He suggested two more tips, which we added. We later found public pages supporting one of them; the other is still marked unverified. He also found two cut-offs too mild (the "tell someone where you are going" and "bring a warm drink" tips), and we lowered both to freezing. This was a wording and threshold review, not a clinical one, and the app says so.

## What we learned
Good health-adjacent software is mostly restraint: saying less, saying it clearly, being honest about what is unverified, and keeping a person's data on their own device.

## What's next for WinterWise
- Have an oncology clinician or nurse review every rule, threshold and source.
- Find sources for the 5 remaining tips, including the hydration tip our reviewer suggested, or remove them.
- Let care teams supply their own rule sets for specific treatments.
- Add reminders before the best hour of the day.
- Add more languages.

_Disclaimer: WinterWise gives general information only. It is not medical advice. Contact your care team._
```

*Optional, only if you want a personal line:* add one true sentence of your own under Inspiration. Skip it if you have none. Nothing in the story depends on it.

---

## 3. Built with (19 tags, limit 25)
```
Next.js, React, TypeScript, Tailwind CSS, Node.js, Vercel, GitHub, Open-Meteo Forecast API, Open-Meteo Geocoding API, Web Geolocation API, localStorage, Three.js, WebGL, GLSL, Web Audio API, Service Worker, Vitest, ESLint, Claude Code
```

## 4. Try it out links
```
https://winterwise2026.vercel.app
https://github.com/rutvikdeshpande09/winterwise
```

## 5. Project media
- **Gallery images** (3:2, 1500x1000), upload in this order, from the project folder `docs/gallery/`:
  1. `2-go.png`  2. `1-caution.png`  3. `3-stay-in.png`  4. `5-your-plan.png`  5. `6-day-and-week.png`  6. `4-landing.png`
- **Video demo link:** **[YOU]** paste the YouTube or Vimeo link (public or unlisted, 3:00 or less).

---

## 6. Abstract (296/300 words)

```
WinterWise helps people in cancer treatment get through winter more safely. Cold, wind, snow and ice affect people differently depending on their side effects: numb hands and feet, a weakened immune system, fragile skin, hair loss, or fatigue and dizziness. Weather apps give everyone one answer.

A patient ticks the side effects that apply and shares a location, by browser geolocation or city search. WinterWise fetches live conditions and a seven-day forecast from Open-Meteo and runs them through a transparent, data-driven rules engine. The result is a large GO / CAUTION / STAY IN status, a short checklist of three to five gentle tips, and the best hour to go outside. A scrubber, a 24-hour chart, a morning-to-night timeline and a week-ahead view show how the status changes. A "Why this status?" panel lists exactly which rules fired. A caregiver can open a read-only link, and the plan can be printed for appointments.

A real-time 3D snowy forest, built from code with no external assets, reacts to the data. It tints green, amber or rose with the status, while snowfall, wind, fog, daylight and an aurora follow the forecast. The interface suits people who may be tired, cold-numb or low-vision: 18px+ text, AA contrast, large touch targets, a status that never relies on colour alone, a Fahrenheit/Celsius switch, a 3D off switch, and reduced-motion support. It works offline from the last saved forecast.

Privacy is built in: no accounts, no database. Everything stays in the browser, and the only outside requests go to Open-Meteo.

Every rule lives in one JSON file so a clinician can review it. Twenty-five of 30 tips are compared with the public pages they cite; the rest are marked for verification. WinterWise is a support tool, not medical advice.
```

---

## 7. Additional info
- **Category:** Patient Experience & Support
- **Stream:** **[YOU]** pick the option that matches you
- **Joined Discord (required for rewards):** Yes, after you join the server
- **Discord username:** **[YOU]**
- **File upload:** none needed

## 8. Disclosure line (paste where Devpost allows a note, or at the end of the story)
```
The first prototype was discarded before the event opened. This repository was rebuilt from scratch during the event window (first commit Dec 18, 9:49 PM PST). Built with AI assistance from Claude Code.
```

---

## 9. Final check before you press Submit
- [ ] Open https://winterwise2026.vercel.app in a private window. Landing page loads, tick one side effect, pick a city, the status appears.
- [ ] The video plays when logged out and is 3:00 or less.
- [ ] Abstract is 300 words or fewer (it is 296).
- [ ] Nowhere does it say "clinician-reviewed" or "OncoLink-reviewed". The review credit is Bhavesh Adivi, wording and cut-offs only.
- [ ] Discord username and stream are filled in.
