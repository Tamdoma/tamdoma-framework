# Fork notes A: menu-behavior

2026-11-13, written before reading B/C/D notes.

## Q1

- Pick: b. Removes both fixed executable programs (the findable 476- and 1,122-byte strings, map-merged M1, M2, M10), keeps the one lost behavior with a conformance claim (WCAG 2.2 2.4.11: an open panel must not hide the focused item after focus moves on, map-merged M8) as one renderer CSS line per surface, and keeps every package hook unchanged so built networks can take it by upgrade. Cost: Escape close and outside-click close are lost; the summary toggle and the nav groups' shared `name` remain the close paths. The CSS line is itself a fixed renderer string, but short, standard-shaped and inside each site's own hashed stylesheet next to the renderer CSS lines that already ship there (map B F2).
- Rejected a: same removal, but an overlay panel keeps covering content a keyboard user has tabbed into (B and D measured it stays open, map-merged M4), which is the 2.4.11 failure shape; that loss is not redundant, so it conflicts with the operator's lock.
- Rejected c: leaves the report's harm (exact-snippet findability across clients) in place.
- Rejected d: identical file bytes and content-hashed name on every site, so the same exact-match harm in a URL; adds asset emission for JS the renderer lacks today.
- Rejected e: changes the hooks every package's CSS, `page-measure.mjs` and the rubric bind to; built networks could not take it without new packages, so the held network keeps the footprint; top-layer positioning and the iOS dismiss history add risk.
- Evidence:
  - better-than-training, local measurement 2026-11-13, headless Chromium 153.0.8010.12 via the repo's `launchTestBrowser`, scratch page (deleted): rule `body:has(:focus-visible:not(.site-menu *)) details.site-menu[open] > ul { visibility: hidden; }` with an absolutely positioned panel. Mouse open: open, visible. Keyboard open then Tab through both links: visible. Tab into a content link: still `open`, panel hidden. Shift+Tab: focus lands on the summary (hidden links leave the tab order), panel visible again. Mouse reopen and click on blank page area: stays open and visible (outside-click close lost). Not proven: Safari and Firefox `:has()` + `:focus-visible` behavior, a text input click in content (matches `:focus-visible` in Chromium, would hide the panel), assistive technology.
  - better-than-training: `:has()` Baseline 2023 (Chrome 105, Safari 15.4, Firefox 121) and `:focus-visible` Baseline 2022, model knowledge to confirm against MDN in the leaf design.
  - better-than-training: W3C Understanding 2.4.11 (map D F21): passes when the content collapses on focus leave or a dedicated key hides it.
- Pitfalls:
  - The rule hides with `visibility`, so the panel's links leave the tab order while hidden; Shift+Tab returns to the summary, not the last link. Removed by stating it in the leaf design as accepted behavior and covering it in the browser test.
  - A package CSS rule with higher specificity could re-show the panel. Removed by the leaf's browser proof on a real styled fixture package at phone and desktop widths, using the existing captures (no new check).
  - The nav-group rule must use the nav's own scope (`.site-nav *`) so focus inside another group or the phone menu does not hide it wrongly. Removed by a browser case over two groups.
  - Tests that encode Escape and focus-leave close (`package-menu.test.ts`, `package-nav-groups.test.ts` criterion 5) change with the fix (signpost 3a); `run-render-sites.test.ts` asserts zero non-JSON-LD scripts, which stops a later re-add without a new block.
- Question the fork does not ask: none material.

## Q2

- Pick: a. Same mechanism on both surfaces; a split leaves one fixed script on every grouped site (map D Q2).
- Rejected b: no evidence favors a different answer; the desktop overlay case is the one the CSS rule exists for.
- Evidence and pitfalls: as Q1.
