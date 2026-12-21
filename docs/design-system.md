# WinterWise Design System

Original design written in our own words. Mood: arctic and icy, frosted glass, soft cold
gradients, calm pacing. The only outside input was a public two-swatch palette (#b6bac5,
#383e4e) pointing at a cool slate direction. No code, copy, images, logos, fonts or 3D
assets were copied from any reference site.

## Mood
Polar night. Frosted-glass cards float over a deep blue-slate gradient with a faint aurora
glow. The GO / CAUTION / STAY IN badge is the hero: the largest, brightest element.

## Palette
| Token | Hex | Use |
|---|---|---|
| night-950 | #08111D | page base |
| night-900 | #0E1B2C | gradient mid |
| night-800 | #16283E | gradient end |
| frost-50 | #F2F8FD | primary text (~16:1) |
| frost-200 | #C9D9E8 | secondary text (~11:1) |
| frost-300 | #AFC3D6 | muted text (>= 7:1) |
| ice-400 | #8FD3F4 | links, focus ring, accents |
| aurora | #6FE3C1 | soft glow |
| go | #7CE8B0 | GO status |
| caution | #FFD36B | CAUTION status |
| stay | #FF9C9C | STAY IN status |

Status is never colour-only: each state also has a word, an icon shape and a sentence.

## Type
- Display: **Outfit** (Google Fonts, OFL). Body: **Atkinson Hyperlegible** (Google Fonts,
  OFL), designed for low-vision readers.
- Body 18px minimum, line-height 1.6. Badge word: clamp(3rem, 14vw, 6.5rem).

## Spacing, radius, depth
- 4px base. Sections breathe at 48 to 112px. Touch targets >= 56px.
- Radius 16 controls, 28 cards, pill for buttons.
- Glass: white at 7%, 1px white 16% border, blur(18px) saturate(1.2), soft cold shadow,
  solid fallback without backdrop-filter.

## Motion
- Slow and calm: 400 to 700ms ease-out. One small canvas of snow, paused when the tab is
  hidden. A 6s opacity-only glow on the badge.
- `prefers-reduced-motion: reduce` removes snow, glow and transitions. No WebGL.

## Layout
- Mobile-first single column; two-column dashboard from 64rem. Badge first, then best hour,
  checklist, forecast, share, footer.

## Guardrails
- WCAG AA contrast, visible 3px focus ring, semantic landmarks, labelled inputs, `aria-live`
  on status. No images, no client libraries beyond React. Target Lighthouse mobile 90+.

## Polish checklist (applied before publishing)
- Meta tags and a 1200x630 preview image (`public/og.png`), plus canonical URL and Twitter card.
- Eased page gradient (many stops) so there are no visible bands.
- Slashed zeros and tabular digits on monospace readouts.
- Top-edge highlights on glass and buttons; shadows tinted blue, not grey.
- Nothing scrolls sideways: the hourly list is a wrapping grid, not a carousel.
- Smallest text is 16px. Status is spelled out in words, never colour alone.
- Header controls stay on one line on a phone. Full-height sections use `svh`.
- Visible focus ring kept on every control.
