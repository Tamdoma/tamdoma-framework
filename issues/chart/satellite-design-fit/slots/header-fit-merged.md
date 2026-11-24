# header-fit-at-save: merged notes (A, B, C), 2026-11-23, HEAD cd021adb3d

## Q1. How a package's header fit becomes known at save

- (a) measure the scratch prepare preview's home page with the existing `measurePhoneHeader` / `measureHeaderFit`, judged by the review's own `measuredStateFailures` moved to `_shared/libraries/` and imported by both save and review; one browser launch per single-site save run; refusal `SITE_PACKAGE_HEADER_FIT: <width>: <failure>`; one rule line in `SITE_PACKAGE_RULES` so writer and checker share the rule (A,B,C). Runs last, only when every other rule passed, inside `pinnedRendererViolations` before the scratch delete, single-site mode only, never in `--network` (B,C). Served over `serveStatic`, never `file://` (`isBrand` needs an http origin) (C). A failed browser launch refuses loudly (A,B,C). Cost: a browser launch of a few seconds per clean save run; the design phase needs Chromium, which the same walk already needs at review (B).
- (b) CSS rules: rejected (A,B,C). Second definition of fit (3a), cannot see glyph widths, label text or font metrics; the 7 sites had three different causes (B).
- (c) renderer-owned layout: rejected (A,B,C). The package owns header CSS by contract (`site-design.md` `## Constraints`, `styles.ts` `packageStylesheetLines` appends `site.css` last); renderer 1.9.3 (`1d1fa3bbe0`) already did this for pooled chrome and the package cutover reopened the class (A,B).

Evidence: preview vs built header bytes are equal except asset hrefs, font preload set and the photo-free body (B table, C list; `renderSitePackage` both branches). Photo overflow is page-level `overflow_x_px`, so a photo that overflows passes at save and fails at review: the save pass is necessary, not sufficient, and the review measure stays (B F1).

Charting probe (A, 2026-11-23, free): the committed `homepage-chain/site-packages/site-1`, `site-2`, `site-2-repair` rendered through `renderSitePackage` prepare (source renderer 1.18.1) and measured over `serveStatic` with one `launchIsolatedBrowser` at 360, 390, 1024, 1440: `measuredStateFailures` returns no failure for any of the 12 measures. Limits: source renderer, not a frozen bundle; seed inputs plus the `s1-display-copy` recording's `home-display.json`.

Pitfalls and removal: save and review judging differently, removed by the one moved function (A,B,C); a browser-less host passing blind, removed by a loud refusal (A,B,C); browser on a broken package, removed by measuring last (B,C).

## Q2. Widths

- Every header width the review measures, 360, 390, 1024, 1440, from one exported list (A,B,C). Two more page loads on the open browser; the desktop nav form is also picked blind (B). Phone only: rejected, it splits the review's one header contract and leaves desktop wrap to the late loop (A,B,C).
- Where the list lives: B exports it once and the capture library imports it, accepting one recapture of live captures because `satellite-site-capture.ts` is a measurement source (`measurementIdentity`); measurement sources changed in 34 commits in 30 days, and no committed test ties a recording to the current hash (B; A verified: `run-fixtures.ts` compares to a live `measurementIdentity()` only). C keeps the capture library untouched in this leaf to keep the hash, with the list in the new header-fit module, so the capture library keeps its own literals until a later leaf.
- `menu-open`, `nav-groups`, `scrolled`, `anchor` stay review-only and are stated unproven at save (B).

## Q3. Suite stays browser-free

- Seam: reuse the existing `SATELLITE_REVIEW_CAPTURE_STUB=1`, with one stderr line saying fit was not measured (A,B). C: a new opt-out name `SATELLITE_DESIGN_NO_BROWSER=1` or `--no-browser`. All three: default on in the CLI, never an opt-in flag (an omitted flag passes blind).
- Real-browser proof: B puts one #863-shaped case (fixed-width logo beside a long label refused at 360, a fitting package passing) in `package-desktop-nav.test.ts` on a launch that file already makes. C adds `check-site-design-header-fit.test.ts`: library cases on one shared browser plus one CLI run with no stub (2 launches). A: one focused real case plus the judge proven on measured JSON.
- Counts: about 45 passing CLI runs in the suite (B, upper bound by grep); `test:satellite-fixture-network` runs under a 75 s limit inside `cheap` (C).
- Pitfalls: stub leaking into a consumer run, removed by the stderr line and the review measure (B); the proof test must delete the stub from its env (C); no `expect().rejects` around browser promises (C, LESSONS 2026-11-21); the proof uses the real emitter's preview, never hand-written header HTML (B, LESSONS 2026-11-03).

## Q4 (new, raised by B and C). Site 4's mid-word brand break

- Not caught by (a): the phone branch judges `brand_clipped`, `overflow_x_px`, `toggle_visible`; `label_lines` skips the brand (`isBrand`); `styles.ts` gives `.text-role-heading` `overflow-wrap: anywhere` (B,C). The review model caught it from the screenshot.
- B: its own leaf adding a brand word-split field via the existing `JS_LABEL_LINES` walk to `page-measure.mjs` and the shared judge; the 84 committed phone measures under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review` lack the field, so those recordings go stale and the re-record is a paid launch (own leaf under 5a). C: either that follow-up leaf, or remove `overflow-wrap: anywhere` from brand elements in the renderer or package contract.

## Other questions raised

- B Q5: a `menu_label` change after save does not re-open the design; B leaves it to the review.
- B Q6: phase close needs no script proof of fit; the Final gate plus the review stay.
- C: `menu-open` at save on the open browser; C asks, does not pick.

## Where slots differ

1. Width list home (Q2): one home now with one recapture (B) vs untouched capture library (C).
2. Seam name (Q3): existing stub (A,B) vs new opt-out name (C).
3. Proof location (Q3): existing test file's launch (B) vs new file with a CLI run (C).
4. Site 4 (Q4): measure field leaf with paid re-record (B) vs that or a renderer CSS removal (C).
