# Fork notes, slot A: package-seams

HEAD 4561e7959c, source read 2026-10-29 (tier better-than-training: inspected repo code).

## Q1 menu toggle (#471)

- Pick: renderer reads `chrome.json` `menu_label` into `.menu-label` (escaped); the three `.menu-icon` glyph lines leave `templates/styles.ts` `packageStylesheetLines`; the package contract names `.site-menu`, `summary`, `.menu-icon`, `.menu-label` as package-styled. Reason: package owns chrome appearance (cutover D6 says "Layout is model-owned; the renderer keeps only this markup and behaviour"), the glyph is appearance, and `menu_label` is already written, validated and dedupe-checked per site. Removes renderer CSS. Cost: a package that styles nothing shows the label only (still an accessible toggle).
- Rejected: keep default glyph (shared ☰ stays the fingerprint the operator rejected); package chrome owns the whole toggle markup (moves the Escape/focusout script and `<details>` semantics into model output, more save-check rules).
- Evidence: `site-package-render.ts` `packageMenuHtml` literal "Menu"; `templates/styles.ts` lines in `packageStylesheetLines`; `chrome-copy.ts` `parseChromeJson` requires `menu_label`, `chromeStrings` includes it; no package-era reader of `menu_label`.
- Pitfalls: writers all choose "Menu" (short labels exempt from `chrome_copy_repeat`, #475 owned by satellite-content-output) → not this chart, recorded; save check must render the real label → `checkPackagePagesRender` already calls `packageMenuHtml(packageNav(loaded))`, so it passes `loaded.chrome.menu_label` through the same call.
- Question: none.

## Q2 section-background photo (#472)

- Pick: renderer-owned default in `packageStylesheetLines`: `section[data-section][style]` gets `background-size: cover; background-position: center` and padding, and its child `.bg-surface-card` gets an inset (max-width/margin) so photo shows around the card; package rules win by source order; contract names the wrapper. Reason: renderer emits this markup, so renderer gives it working defaults; one rule fixes every package; no model judgement needed.
- Rejected: contract-only plus save check with sample photo (save check validates carriers, cannot judge visibility; failure repeats as sites 2,3,5 "happen to"); drop section-background on package sites (loses a placement type; photo-gate instructions and photo-targets catalog change, larger).
- Evidence: `render-page.ts` `bodyWithPhotos` wrapper string; `.bg-surface-*` opaque background rules in `styles.ts`; save check `photos: []` in `checkPackagePagesRender`.
- Pitfalls: a package that sets its own `section` background or padding fights the default → source order lets package win; contrast of card text on photo → text stays on the opaque card.
- Question: should the save check render one sample section photo to exercise package overrides? A says no (no rule judges it).

## Q3 photo-gate order (#480)

- Pick: `photo-gate.ts` runs prepare only for sites resolving below `PACKAGE_MIN_RENDERER` (frozen pooled bundles); package-era sites get folders, target validation and `photos.json` with no render; previews and package favicon are left to design and build (build already runs `commitPackageFavicon` in `render-sites.ts`). Placement instructions for package-era sites read markdown and the target catalog. Reason: removes the package-era prepare branch from photo-gate (`prepareSiteDist` + `commitPackageFavicon` call), keeps phase order and design's `photos_path` input.
- Rejected: move phase after design (design reads `photos.json`); remove standalone phase (operator gets no photo ask before design); skip prepare only when no package (keeps a branch, previews for the design-detour case only).
- Evidence: `photo-gate.ts` prepare loop before `input.reply`; `design-prep.ts` `photos_path`; `site-dist.ts` `prepareSiteDist` doc says build reuses tokens.yaml/variant inputs.
- Pitfalls: build may expect `tokens.yaml`/SVG bootstrap from prepare → Open for the plan: confirm `runPipeline` non-prepare regenerates them; the design-detour placement loses previews → acceptable, package exists, instructions say read markdown.
- Question: does design or any check read photo-gate's preview or tokens for a package site?

## Q4 contact reachability (#473)

- Pick: one rendered-HTML rule "every indexable sitemap page other than home has an inbound `<a href>` from another rendered page", in `link-payload-core.ts` beside `evaluateClientLinkPlan` (same `htmlByRoute` input), run by `checkPackagePagesRender` (save) and `audit-core.ts` (dist). Delete the markdown section-root check in `verify-network.ts` and its instruction line. Reason: one rule on the real output covers contact, roots and children; removes a second, partial rule (map loop 4).
- Rejected: contact-only rule (leaves the class for other pages and keeps the markdown check); migration adds contact to `nav_routes` (writer-composed nav can still omit it).
- Evidence: `verify-network.ts` section-root check; `site-design.ts` requires `{{{nav}}}` once; `checkPackagePagesRender` "client-link-save-rule" precedent.
- Pitfalls: writer gets no early signal at content-verify → design save fails and designer links it in chrome; existing networks fail audit on rebuild → correct.
- Question: does `noindex` thank-you page need exclusion (yes, noindex excluded).

## Q5 release (#471, #472, #494)

- Pick: one leaf owns both renderer source changes and one freeze (minor, 1.14.0), plus #494's `cwd` fix in the release test. Existing pins move only through the existing design-prep upgrade. Reason: one frozen directory instead of two; the freeze runs the release suite #494 fixes.
- Rejected: separate leaves plus freeze leaf (adds a blocked-by chain for two small changes); moving pins outside redesign (operator's call per network).
- Evidence: `freeze-renderer.ts`; `b5d8c67228`; design-prep upgrade selection comment.
- Pitfalls: Q4 rule in save check touches `site-package-render.ts` → it is source used by the save check, not frozen output; still check whether `checkPackagePagesRender` bundles into `render.js`.
- Question: none.

## Settled items

- #489: agree. #494: agree, in the release leaf.
