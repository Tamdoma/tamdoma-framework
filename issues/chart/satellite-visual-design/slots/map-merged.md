# Chart map merged: satellite-visual-design (main 042d4644d, 2026-10-21)

Sources: [map-A](map-A.md), [map-B](map-B.md), [map-C](map-C.md).

## Causes at main

- #344 ran renderer 1.8.7. Main is 1.9.1 with 4/4/2/4/4 slot choices and a network pre-pass that spreads hero×columns and header_nav×footer pairs (`variant-assignment.ts`, closed variant-spread) (A,B,C). Module counts in the report are stale. Spread moves module ids, not look (B,C).
- No design step: blueprint runs no design skill (A,B,C). Tokens come from `generateSatelliteTokens(persona)` inside the build (`site-dist.ts:700-704`) (C), and that generator emits empty font families (`generate-satellite-tokens.ts:303-305`) (B,C). `tokens-css.ts` reads colours only (B,C). `styles.ts:64` fixes `system-ui` for every site (A,B,C). No radius, spacing, density or type axis exists (C).
- The design chain skills are not plug-compatible: mockup emits Tailwind prototypes, components emits Astro maps the static renderer does not read (B,C).
- Menu: `siteMenu()` emits `<details>` with summary = label text, Escape-only close, no close control (A,B,C). Below 70rem the panel is `position: fixed`, the overlay (`inset: 0`) can paint over its own summary, so on touch the open menu may have no reachable close (A,B,C). Summary has no tap-target size or button styling (C).
- Phone header: wrap and ellipsis rules since 1.8.7 (`styles.ts:75-95`) (B,C). Ellipsis can clip the business name at 360 (A,B). `header_fit` is measured only at 1024/1440 (A,B,C). Default 360/390 captures do fail on page overflow (B,C).
- Logo: seed pick of 8 families over 4 shared compositions, Arial/Helvetica text, fixed 2rem height, no model SVG by rule (A,B,C). Header places the logo image beside a second business-name string, so wordmark logos repeat the name (B).
- Favicon untied from logo by lock: satellite-favicon destination "separate from its logo", catalog Q5 5a untied (A,B,C). It shares only the site letter and token colours (C).
- Review: impeccable `density-capped`/`advisory` never fail; P2 fails only when both slots of a pair are shared; "styling overlap on its own never fails" (A,B,C). Network audit compares content, DOM, slugs and design-system slug (tokens hash), so any palette change passes (B,C). Near-similarity is advisory (`network-near-similarity.ts`) (C).
- `verify-rendered-review.ts:199-239` halts on module/content/photo defects instead of creating repairs, so a new verdict without a repair route strands a site (B).

## Material forks

1. Design source (A,B,C agree): curated design profiles held by the static renderer, recorded per site, spread across the network, frozen with the renderer. Rejected: per-site model design step (cost every build, nondeterministic, breaks freeze and Q16 rebuild) (A,B,C); review-only (no repair) (A,B,C).
   - Typography: bundled OFL woff2 pool in the renderer closure, heading/body pairs per profile (A,C; B: licensed local fonts). Precedent: favicon font with license and sha (`favicon-marks/draw.ts`) (C). System stacks rejected: differ per visitor OS while review captures one OS (C).
   - Depth: A one profile record (fonts, scale, spacing, radius, surfaces, section and hero treatment); B profiles with coordinated page and chrome styling; C token axes in code plus archetype values as data, split into two leaves.
2. Phone chrome as its own leaf (A,B,C). Keep native `<details>` (A,B,C), add an in-panel close control and button-sized styled toggle (A,C), non-modal panel, no focus trap (B), verify touch close, Escape, focus return, last link, JS off (B,C). Phone header wraps rather than clips (A,B). `header_fit` at phone widths (A,C), 320 as a focused test per WCAG 1.4.10 (B).
3. Logo and favicon: A reopens the lock in one direction only: the logo takes the site's recorded favicon mark as its icon, wordmark is the name in HTML text in the profile's heading font; favicon assignment, catalog and records unchanged. B and C keep the lock and harmonize through colour or shape family; C: one mark rarely reads at both 16px and 2rem; B: deriving the favicon from the logo collapses catalog capacity and migrates live marks.
4. Logo finish: B, C improve deterministic compositions with long-name and final-size legibility fixtures; A replaces the logo-in-header with mark plus text, removing the duplicated name.
5. Review teeth: A measured only (theme applied from computed styles, profile as a P2 slot, phone header fit, menu close); B named-evidence visual judgment with a defined repair route; C measured plus narrow named-evidence judgment routed to the existing `assignment` repair. All keep simplify Q11 advisory.
6. Version reach (A,B,C agree): fresh builds and explicit renderer upgrades only, assets resolved by version (simplify Q16). Held sbb network gets it by operator upgrade.

## Outside evidence

- W3C APG Disclosure Navigation Menu: site nav does not need menu roles, disclosure pattern (A,B). Cloud Four, "A details element as a burger menu is not accessible" (A). Scott O'Hara 2018, details/summary as disclosure, SR variance (A).
- W3C SC 1.4.10 Reflow, 320 CSS px (B). NN/g Aesthetic-Usability Effect: looks mask usability problems (B).
- WebDevJudge (arXiv 2510.18560, ICLR 2026): model judges lag human experts on web quality; pairwise beats single grading (A).
- C ran no web search.

## Pitfalls

- Token output that never reaches pages: prove producer to CSS to capture for each profile (B,C).
- New ids hiding the same look: spread look axes (profile, font pair), not slot ids (B,C).
- A verdict with no repair route loops the gate: capability first and a named repair route for every new finding (A,B,C).
- Fonts drift on pinned rebuilds: fonts inside the frozen closure (B,C).
- Font bytes slow first paint: subset, swap, one preloaded face (A,C).
- Pool exhaustion: size above max network and halt loudly like variant-pool (C).
- `theme_mode: both` doubles QA per axis (C).
- Pinned offsets are hand-measured per header variant; profile fonts change heights (A).
- Parallel renderer leaves collide on one frozen version: A existing practice refreezes at rebase (f4c0e6ac5), B merge after page-structure, C sequential freezes.

## Supplies

- Picks need no keys, paid calls or deploys (A,B,C). OFL font files with license and sha (C). A model judge or per-site design step would need launches (A,B,C).

## Where slots differ

- Favicon lock: A reopen (logo reads favicon mark); B, C keep.
- Review teeth: A measured only; B, C add named-evidence judgment.
- Leaf count: A 3, B 4, C 7 (C adds archetype split, favicon alignment, similarity calibration).
- Freeze order: A parallel; B, C ordered.
