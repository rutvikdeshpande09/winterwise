"""Builds the clinician review sheet (HTML) from data/rules.json. Print it to PDF with Chrome. Usage: python3 scripts/review_sheet.py out.html"""
import json, html, sys
rules = json.load(open('data/rules.json'))
LAB = {"any":"Everyone","cold":"Cold sensitivity","neuropathy":"Numbness or neuropathy","immune":"Weakened immune system","skin":"Dry or fragile skin","hairloss":"Hair loss","fatigue":"Fatigue or dizziness"}
ORDER = list(LAB)
f = lambda c: round(c*9/5+32)
def clause(c):
    m, op, v = c['metric'], c['op'], c['value']; lo = op in ("<=", "<")
    if m == "feelsC": return f"Feels-like temperature {f(v)}°F ({v}°C) or {'colder' if lo else 'warmer'}"
    if m == "tempC": return f"Air temperature {f(v)}°F ({v}°C) or {'colder' if lo else 'warmer'}"
    if m == "windKmh": return f"Wind {round(v*0.621371)} mph ({v} km/h) or {'stronger' if not lo else 'lighter'}"
    if m == "precipMm": return f"Precipitation {v} mm ({v/25.4:.2f} in) or more"
    return {"snow":"It is snowing","freezingPrecip":"Freezing rain or drizzle","fog":"Fog","storm":"Thunderstorm","isDay":"Daytime" if v else "Night"}[m]
SEV = {"stay":("STAY IN","#b3261e"),"caution":("CAUTION","#8a5a00"),"info":("Info only","#3b5b73")}
NAME = {"NCI":"National Cancer Institute","CDC":"CDC","OncoLink":"OncoLink"}
def src(r):
    if r['verify'] != "SOURCE-CHECKED": return "Not yet checked against a source"
    def one(s):
        d = s.get('sourceReviewed', '')
        return f"{s.get('sourceTitle','')} ({NAME.get(s['source'], s['source'])}{', ' + ('' if d.startswith('published') else 'reviewed ') + d if d else ''})"
    return "Compared with: " + "; ".join(one(s) for s in [r, *r.get('moreSources', [])])
rows = []; n = 0
for g in ORDER:
    for r in [x for x in rules if x['sideEffect'] == g]:
        n += 1; s, col = SEV[r['severity']]
        rows.append(f"""<tr><td class=n>{n}</td><td><b>{LAB[g]}</b></td><td>{'<br>and '.join(html.escape(clause(c)) for c in r['condition'])}</td>
<td><span style="color:{col};font-weight:700">{s}</span></td><td>“{html.escape(r['tip'])}”<div class=src>{html.escape(src(r))}</div></td>
<td class=rv>☐ Fine &nbsp;☐ Change &nbsp;☐ Remove<div class=ln></div><div class=ln></div></td></tr>""")
checked = sum(r['verify'] == "SOURCE-CHECKED" for r in rules); T = len(rules)
doc = f"""<!doctype html><html><head><meta charset=utf-8><style>
@page{{size:Letter landscape;margin:0.5in}}
body{{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#111;font-size:11.5px;line-height:1.35}}
h1{{font-size:26px;margin:0 0 4px}} h2{{font-size:16px;margin:18px 0 6px}} .lead{{font-size:14px}}
.box{{border:1.5px solid #333;border-radius:8px;padding:10px 14px;margin:10px 0}}
table{{border-collapse:collapse;width:100%}} th{{background:#e8eef3;text-align:left;font-size:11px}}
td,th{{border:1px solid #9aa;padding:3px 6px;vertical-align:top}} tr{{page-break-inside:avoid}}
.n{{width:22px;text-align:center}} .src{{color:#555;font-size:10px;margin-top:3px}} .rv{{width:190px;font-size:11px}}
.ln{{border-bottom:1px solid #999;height:13px}} .pb{{page-break-before:always}} li{{margin:3px 0}}
</style></head><body>
<h1>WinterWise: tip review sheet</h1>
<p class=lead>A free web app that helps people in cancer treatment decide whether it is a good day to go outside in winter. We would value a short look from someone who works in oncology.</p>
<div class=box><b>What we are asking (about 15 minutes):</b> look at the {T} tips on the next pages. For each, tick <b>Fine</b>, <b>Change</b> or <b>Remove</b>, and add a note if you like. Please tell us if any tip or temperature could be unsafe, too strong, or too vague. You can mark this sheet by hand, or just reply to the email with the numbers.</div>
<h2>What the app does</h2><ul>
<li>The person ticks which treatment side effects they have (cold sensitivity, numbness or neuropathy, weakened immune system, dry or fragile skin, hair loss, fatigue or dizziness).</li>
<li>The app reads the live weather forecast for their place (temperature, wind, snow, ice, fog) and shows one of three results: <b style="color:#1b7a4b">GO</b>, <b style="color:#8a5a00">CAUTION</b> or <b style="color:#b3261e">STAY IN</b>, plus a short checklist and the gentlest hour of the day to go out.</li>
<li>The result comes from the rules in this sheet. If any <b>STAY IN</b> rule matches, the result is STAY IN. Otherwise, if any <b>CAUTION</b> rule matches, it is CAUTION. Otherwise it is GO. “Info only” tips never change the result.</li>
<li>A caregiver can be sent a read-only link that shows only the result and the checklist. Nothing about the person’s health is stored on a server.</li></ul>
<h2>Please know</h2><ul>
<li>The app says clearly that it is <b>not medical advice</b> and tells people to contact their care team. It has <b>not</b> been reviewed by a clinician yet. That is why we are asking.</li>
<li>Of the {T} tips, {checked} were compared with a public page from a cancer center, OncoLink, the National Cancer Institute, CDC or the National Weather Service (shown under the tip). The other {T-checked} are general advice we have not yet fully matched to a source.</li>
<li>Temperatures are “feels like” values from the forecast, shown in °F with °C in brackets.</li>
<li>Demo: https://winterwise2026.vercel.app &nbsp;·&nbsp; Code and rules: https://github.com/rutvikdeshpande09/winterwise</li></ul>
<div class=pb></div><h2>The tips</h2>
<table><thead><tr><th>#</th><th>For</th><th>When this is true</th><th>Result</th><th>What the app says</th><th>Your review</th></tr></thead><tbody>{''.join(rows)}</tbody></table>
<div class=pb></div><h2>A few overall questions</h2>
<p>1. Are any of the temperature or wind cut-offs too high or too low for people in treatment?</p><div class=ln></div><div class=ln></div><div class=ln></div>
<p>2. Is anything missing that you would tell a patient about winter? (For example: a side effect, a risk, or a time to call the care team.)</p><div class=ln></div><div class=ln></div><div class=ln></div>
<p>3. Is the wording clear and calm enough for someone who is tired or anxious?</p><div class=ln></div><div class=ln></div><div class=ln></div>
<p>4. May we say in our project description that a named reviewer looked at the tips? If yes, how would you like to be named (or would you prefer to stay anonymous)?</p><div class=ln></div><div class=ln></div>
<p style="margin-top:20px;color:#555">Thank you. Your feedback will only be used to improve the tips. We will not say anyone reviewed WinterWise unless they tell us we may.</p>
</body></html>"""
open(sys.argv[1] if len(sys.argv) > 1 else '/tmp/review.html', 'w').write(doc)
