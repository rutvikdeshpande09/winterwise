# WinterWise demo video: script and screen plan

Limit **3:00**. Aim for **2:50**. Voice-over, no music with lyrics. About 330 spoken words.

## Before you record (10 minutes)

1. **Pick a cold city so the app shows a real warning.** Try Minneapolis, Duluth, Fairbanks or International Falls. Check the live feels-like first: at 14°F (-10°C) or colder you get CAUTION or STAY IN with neuropathy ticked. If every city you try is mild, tell me and I will make a demo-weather link.
2. **Use a fresh window.** Open Chrome, Incognito, one window at 1440 x 900, zoom 100%. This resets saved data so the landing page and setup show.
3. **Open these tabs, left to right, but do not click them yet:**
   1. https://winterwise2026.vercel.app
   2. an empty tab (for the caregiver link, you will paste it in later)
   3. https://github.com/rutvikdeshpande09/winterwise/blob/main/data/rules.json
4. **Allow location** when asked, or skip it and use city search (both are in the script).
5. **Record with QuickTime** (File > New Screen Recording) or press Cmd+Shift+5. Close notifications. Turn the wind sound off.
6. **Record the voice-over live while you click**, or record the screen first and speak over it. Two takes is normal.
7. **Upload to YouTube**, set it to Public or Unlisted, copy the link into Devpost.

## Script

| Time | Show on screen | Say |
|---|---|---|
| 0:00-0:15 | Landing page, headline "Is today a good day to go outside?" over the snow | "Winter is harder when you are in cancer treatment. Numb fingers you cannot feel, icy paths when you are dizzy. A weather app gives you a number. WinterWise gives you a plan." |
| 0:15-0:30 | Scroll the landing page slowly past "the gap we are closing" and "What cancer-care guidance already says" | "Cancer-care groups already warn about cold, ice and infection risk. But that advice is spread across pages, and weather apps do not connect it to you." |
| 0:30-0:45 | Tick Numbness or neuropathy, Fatigue or dizziness, Hair loss. Press Build my plan | "You tell us what winter is like for you. Six checkboxes, saved only on your device. No account, no database." |
| 0:45-1:00 | Choose Use my location, or type the city and pick it | "Share your location, or search a city. We only use it to fetch the forecast from Open-Meteo." |
| 1:00-1:25 | Dashboard. Hold on the big status, move the pointer, scroll gently through the snow, click once for a gust | "One word: GO, CAUTION or STAY IN, with an icon, so it never relies on colour alone. Behind it a real-time 3D forest reacts to the real weather: snowfall, wind, fog, daylight. All of it is generated in code." |
| 1:25-1:50 | Drag the scrubber toward night, then press the best-hour button. Scroll to the 24-hour chart | "Drag through the day and the status and the scene change with it. We score every hour for your side effects and find the gentlest time to go out. The rule is simple: if any STAY IN rule matches, it is STAY IN. Otherwise, if any CAUTION rule matches, it is CAUTION. Otherwise, GO." |
| 1:50-2:15 | Checklist. Click one source link, then point at a tip with no source link and at the note under the list. Open "Why this status?" | "A short checklist, most important first. Tips we checked show the public page they were compared with. Tips still being reviewed say so. And Why this status shows exactly which rules fired. Nothing is hidden." |
| 2:15-2:30 | Timeline, week ahead, then the unit button to switch °F to °C | "A morning-to-night timeline and a week ahead, in Fahrenheit or Celsius." |
| 2:30-2:42 | Press the share button, paste the link into tab 2, show the read-only page. Then press Print and show the one-page plan | "A caregiver gets a read-only link with only the status and checklist. No health details, no location. And you can print the plan for your care team." |
| 2:42-3:00 | Tab 3, `data/rules.json` on GitHub, scroll slowly. End on the WinterWise name and the URL | "Every rule is plain data a clinician can review. Twenty-five of thirty tips are source-checked, the rest are marked for review, and it is not medical advice. WinterWise: a calmer winter, built around you." |

## What each judging box wants to see (35% + 30% + 20% + 15%)

- **Pain point (20%):** the first 30 seconds. Cancer, treatment side effects and winter in the same sentence.
- **Works as intended (35%):** every button you press works first time. Show scrubber, best hour, why-panel, share, print, unit switch. Do not rush a click.
- **Real use and impact (30%):** the caregiver link and the printed plan. Say "appointment" and "caregiver" out loud.
- **Category fit (15%):** say "patient experience" or "support" once, for example "a calmer winter for people in treatment".

## Do not say
- "Clinician-reviewed" or "approved by OncoLink". It is neither. The honest line is in the last 18 seconds.
- Any medical promise such as "keeps you safe". Say "helps you plan".

## If something goes wrong
- Weather will not load: refresh, or pick another city. The app also works from its last saved forecast.
- 3D looks heavy or the video lags: switch the 3D button off for a take, or close other tabs.
- Over 3:00: cut the 0:15-0:30 landing scroll first.
