# Devpost submission draft

Character and word limits were counted in code. Edit freely. Items in [brackets] need you.

## General info
**Project name** (10/60): WinterWise

**Elevator pitch** (198/200):
WinterWise turns live weather into a winter safety plan for cancer patients: pick your side effects and a live 3D snowfall shows GO, CAUTION or STAY IN, with a checklist and the best hour to go out.

## Project story (paste into "About the project", Markdown)

## Inspiration
Winter is hard on everyone, but for someone in cancer treatment, a walk to the car can mean numb fingers that cannot feel the cold, a tired body on an icy path, or skin that cracks in the wind. Weather apps tell you the temperature. They do not tell you what it means for *you*. We wanted a tool that answers one gentle question: "Is it okay for me to go out today, and how do I do it safely?"

_[Add your own reason for building this here, if you have one. Keep it true to you.]_

## What it does
WinterWise turns your treatment side effects and the live local weather into a calm, personal winter plan.

- **Tell us about your winter.** Tick any of six side effects: cold sensitivity, numbness or neuropathy, a weakened immune system, dry or fragile skin, hair loss, fatigue or dizziness.
- **Share where you are.** Use your location, or search for a city.
- **Get your status.** A large **GO / CAUTION / STAY IN** badge is the first thing you see. It uses a word, an icon and a sentence, never colour alone. Behind it, a realistic 3D snowy forest tints green, amber or rose to match, and the snowfall, wind, fog and time of day follow the live forecast. Scrub through the day to see each hour's status.
- **Follow a short checklist.** Three to five general tips, most important first, that you can tick off.
- **Find the best hour.** We check each hour from 8am to 6pm and suggest the gentlest window to go outside.
- **Keep a caregiver in the loop.** One tap makes a read-only link with only the status and the checklist. No health details, no location.

## How we built it
- **Next.js (App Router), TypeScript, Tailwind CSS and three.js**, deployed on **Vercel** with automatic deploys from GitHub.
- **Open-Meteo** for the forecast and city search. No API key and no account needed.
- **A data-driven rules engine.** All rules live in `data/rules.json` as `{sideEffect, condition, severity, tip, source}`. The engine keeps the rules that match the person and the weather. Any "stay" rule gives STAY IN, any "caution" rule gives CAUTION, otherwise GO. Because the rules are data, a clinician can review and edit them without reading code. The same engine scores every hour of the day to find the best one.
- **Privacy by design.** There is no database and no login. Side effects, place and checklist progress stay in the browser's `localStorage`. The caregiver link carries only the status, the checklist text and a time.
- **Accessibility first.** 18px+ body text, AA contrast, 56px touch targets, a visible focus ring, labelled inputs, a live status region, and reduced-motion support. The 3D scene is built from code with no external assets, loads after first paint, respects reduced motion, and falls back to light canvas snow on devices without a real GPU.

## Challenges we ran into
- **Saying something useful without giving medical advice.** We kept every tip general and conservative, labelled the app clearly as "Not medical advice", and marked every tip for clinical verification instead of presenting it as fact.
- **Sharing without leaking.** A caregiver link must not reveal a diagnosis. We wrote tips in neutral action language and put only the status and the checklist in the link. Our first version put it in the URL fragment, and some apps dropped it, so we moved it to a query string and tested it again.
- **Adding 3D without hurting readability or speed.** A procedural snow landscape, pines, aurora and 16,000 GPU snowflakes had to stay readable behind text and fast on phones. We darkened the glass and the scene on scroll, compile shaders asynchronously, cap the frame rate, and fall back to 2D when there is no real GPU.
- **Designing for tired, cold-numb and low-vision users.** That meant big type, big targets, calm motion, and a hero status that is readable at a glance.

## Accomplishments that we're proud of
- A working, deployed prototype with live data, a clear hero status and a read-only caregiver view.
- A rules engine that a clinician could actually review, because it is a single JSON file.
- A fast, accessible interface. In our first measurements on a production build, Lighthouse mobile scored 100 for Performance and 100 for Accessibility.

## What we learned
Good health-adjacent software is mostly about restraint: saying less, saying it clearly, being honest about what is unverified, and keeping the person's data on their own device.

## What's next for WinterWise
- Have an oncology clinician or nurse review every rule, threshold and source.
- Let care teams supply their own rule sets for specific treatments.
- Add reminders before the best hour of the day.
- Add more languages and a Fahrenheit-first option.

_Disclaimer: WinterWise gives general information only. It is not medical advice. Contact your care team._


## Built with (tags, 17/25)
Next.js, React, TypeScript, Tailwind CSS, Node.js, Vercel, GitHub, Open-Meteo Forecast API, Open-Meteo Geocoding API, Web Geolocation API, localStorage, HTML5 Canvas, Google Fonts, ESLint, Claude Code, Three.js, WebGL

## Try it out links
- Live demo: https://winterwise2026.vercel.app
- Source code: https://github.com/rutvikdeshpande09/winterwise

## Project media
- Gallery (3:2, 1500x1000): `docs/gallery/1-caution.png`, `2-go.png`, `3-stay-in.png`, `4-onboarding.png`, `5-your-plan.png`. These use simulated weather to show all three states. Add a real-weather screenshot too if you like.
- Video demo link: [YouTube or Vimeo URL after you upload]

## Abstract (293/300 words)

WinterWise helps people in cancer treatment get through winter more safely and comfortably. Cold, wind, snow and ice affect people differently depending on their treatment side effects: numb hands and feet, a weakened immune system, fragile skin, hair loss, or fatigue and dizziness. Most weather apps give the same answer to everyone.

A patient ticks the side effects that apply to them and shares their location, using the browser's geolocation or a city search. WinterWise fetches live conditions and a 24-hour forecast from Open-Meteo and runs them through a transparent, data-driven rules engine. The result is a large GO / CAUTION / STAY IN status, a short checklist of three to five gentle, general tips, and the best hour of the day to go outside. A caregiver can receive a read-only link that shows only the status and the checklist, never health details or location.

An interactive 3D arctic scene reacts to the data: the snowy landscape tints green, amber or rose to match the status, and snow, wind, fog and daylight follow the forecast. The interface is designed for people who may be tired, cold-numb or low-vision: 18px+ text, high-contrast colours, large touch targets, a status that never relies on colour alone, and calm motion that respects reduced-motion settings.

Privacy is built in. There are no accounts and no database. Side effects, location and checklist progress stay in the browser's localStorage, and the only outside requests go to Open-Meteo for weather and city search.

WinterWise is built with Next.js, TypeScript, Tailwind CSS and three.js and deployed on Vercel. Every rule lives in one JSON file, so a clinician can review and change thresholds and wording without touching code. All tips are currently marked for clinical verification. WinterWise is a support tool, not medical advice.

## Additional info
- Category: Patient Experience & Support
- Stream: [choose the option that matches you]
- Joined Discord (required for rewards): [join the server, then answer Yes]
- Discord username: [yours]
- File upload: optional, none needed.

## Optional disclosure line (recommended)
"The first prototype was discarded before the event opened. This repository was rebuilt from scratch during the event window (first commit Dec 18, 9:49 PM PST). Built with AI assistance from Claude Code."

## Demo video script (target 2:45, hard limit 3:00)
Record in daytime in a cold-weather city so the best-hour card shows a real hour. Screen-record a phone-sized window, with voice-over.

| Time | On screen | Say |
|---|---|---|
| 0:00-0:15 | Title, then the onboarding screen | "Winter is harder when you are in cancer treatment. Cold fingers you cannot feel, icy paths when you are dizzy, skin that cracks in the wind. WinterWise turns that into a simple daily plan." |
| 0:15-0:45 | Tick neuropathy, hair loss and fatigue, then Build my plan | "You tell us what winter is like for you. Six simple checkboxes, saved only on your device. No account, no database." |
| 0:45-1:10 | Location screen: Use my location, then show city search | "Share your location, or search for a city. We use it only to fetch the forecast from Open-Meteo." |
| 1:10-1:50 | Dashboard, slow zoom on the badge, then the checklist | "The first thing you see is one word: GO, CAUTION or STAY IN. It is big, it has an icon, and it never relies on colour alone. Below it, a short checklist, most important first. Tick things off as you go." |
| 1:50-2:15 | Best hour card, then the hourly strip | "We score every hour from eight to six and suggest the gentlest time to go out." |
| 2:15-2:35 | Tap Share, open the link on a second device or tab | "A caregiver gets a read-only link with only the status and the checklist. No health details. No location." |
| 2:35-2:50 | Open data/rules.json on screen | "Under the hood, every rule is plain data, so a clinician can review it without reading code. Every tip is marked for clinical verification, and WinterWise is not medical advice." |
| 2:50-3:00 | Logo and URL | "WinterWise. A calmer winter, built around you." |

Tips: keep the pointer slow, avoid music with lyrics, and show the "Not medical advice" footer once.
