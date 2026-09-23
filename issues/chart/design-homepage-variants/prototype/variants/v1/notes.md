# v1 notes

- Direction: one slow, spacious read on Mist where a single very large serif carries the hero and section openings, small quiet sans does everything else, and fine ink lines sketch themselves as you scroll.
- Fonts: Instrument Serif 400 (display) and Figtree 400/500 (text), loaded from Google Fonts with `display=swap`, both SIL OFL.
- Imagery: hand-written inline SVG line drawings, no photos or placeholders. Hero: nested cheek and jaw contours with faint light rays and one coral highlight. Injectables: a contour with small planned tick marks. Lasers: parallel light lines meeting a contour. First visit: concentric skin-contour rings. No literal faces.
- Motion 1, line drawing: every SVG stroke draws via `stroke-dashoffset` (with `pathLength="1"`), tied to the scroll position of its figure. Chrome, Edge and Safari 26+ use CSS `view-timeline` and `animation-range`. Firefox and older Safari fail the `CSS.supports` check and `sketch.js` runs one passive, rAF-ticked scroll pass that computes the same cover progress.
- Motion 2, hairline rules: treatment, why, FAQ and visit dividers scale in on X, and the first-visit connector scales down on Y. Same timelines and same JS fallback. The coral step circles draw as each step enters.
- Reduced motion and no JS: nothing is hidden by default. Every line is fully drawn and all transitions are off. If reduced motion switches on mid-visit, the JS path stops and restores drawn lines.
- Small interactions: nav underline and button colour on hover, FAQ plus/minus rotation. All eased, nothing bounces. No custom cursor, scroll locking or preloader.
- Coral is kept to the logo dot, the hero highlight and the three step circles. Sea glass is a light tint used only behind "Your first visit".
- Not followed: the brief asks everything outside the display face to be small. The three first-visit step titles use the display face at a middle size so the steps can carry the middle of the page.
