# Merged notes: phone-chrome

Sources: [map-A](map-A.md), [B](phone-chrome-B.md), [C](phone-chrome-C.md).

## Q1 menu
- 1a keep native `<details>` (A,B,C). JS-off opening is a measured invariant (`js_off_visibility`, SKILL.md one sanctioned script) and capture clicks `details.site-menu > summary` (C).
- 1b rejected (A,B,C): JS-required navigation, a second no-JS layout, rewritten capture selectors (B,C).
- Gap in 1a as asked (B,C): an in-panel `<button>` cannot close details without JS. B: keep the summary reachable, hide the close button until its handler installs. C: either summary painted above the panel as the JS-off close, or the summary itself becomes the open-state close.
- Non-modal overlay: Tab leaves the last link into content the overlay covers (B,C). C: retire overlay or accept. Menu kinds are spread per site by chrome-plan (A).
- 44px is WCAG 2.5.5 AAA / Apple HIG; AA 2.5.8 is 24px; choose deliberately (C).
- Evidence: `render-page.ts:198-218`, `styles.ts:106-107,124-130`, `page-measure.mjs:1050-1064` `captureMenuOpen` never closes, so close is unmeasured (B,C). W3C APG disclosure navigation (A,B).

## Q2 header
- 2a wrap, no clip; phone `header` capture at 360/390; focused 320 renderer test (A,B,C). WCAG 1.4.10 (B).
- 2b rejected (A,B,C): clipping the business name passes geometry while losing identity.
- `page-measure.mjs:243-260` measures visible nav items only; with the menu closed it returns rows 0, overflow 0, so widening widths alone gives a false green (B). Add measured brand clip (scrollWidth vs clientWidth) and toggle on-screen fields (B,C).
- Keep `rows` as the desktop rule (B).

## Pitfalls with removal
- Brand-center is excepted from wrap (`styles.ts:79-83`); per-variant fixtures at 320/360 including brand-center and pinned-bar (C).
- Pinned offsets hand-measured per variant (`styles.ts:111-118`): re-measure in the same leaf; existing pinned-offset test (A,C).
- Close control scrolls away in a long panel: sticky at panel top (C).
- Focus return on every close path, asserted in `captureMenuOpen` (B,C).
- Two-line brand beside a 2rem logo: align logo to first line (C).
- Desktop must not show panel-only controls (B).

## Open questions raised
- Overlay kind under non-modal (C); brand line cap (C); home-only header capture with pinned-bar topbar (C); longest menu label at 320 (C).
