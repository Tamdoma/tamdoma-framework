# header-fit-at-save, slot B

Read 2026-11-23 at HEAD `cd021adb3d`. `FW/` = `.claude/skills/`, `LIB/` = `FW/_shared/libraries/`. Tier is `practitioner` (code read at HEAD) unless marked.

## The loop

- Maker: the design session writes `chrome.html` and `site.css`. The renderer writes the toggle markup (`packageMenuHtml`, `FW/dev-render-satellite/scripts/site-package-render.ts`). The label text comes from `chrome.json` `menu_label`.
- The maker never sees a render. `FW/design-satellite-homepage/subroutines/units/site-design.md` names no preview, browser or width.
- First sensor today: the rendered review, after build, capture and a review session. Each catch costs a design repair dispatch and the one repair allowance. A second defect is `design-blocked` and needs the operator (`operator`, #863 Urgency).
- Shortest loop: the maker's own Final gate. A refusal there is fixed in the same session and spends no allowance.

## Preview against built page (asked check)

Both come from one function, `renderSitePackage`, in the same pinned frozen bundle. Header bytes are equal except one attribute.

| Part | Prepare preview | Built page | Effect on fit |
|---|---|---|---|
| Chrome, menu, nav links | `chromeParts`, `menuHtml`, `navLinksHtml` | same values | none |
| Stylesheet | `tokensToStylesheet(tokens, faces, packageStylesheet)` as `preview.css` | same call as `/assets/site.<hash>.css` | font-face hrefs only |
| Logo | `<img class="site-logo">` un-hashed `src` | hashed `src`, same `width` and `height` | none |
| Fonts | same files, every face preloaded | `first_screen` faces preloaded | timing only, the measure settles first (`settlePage`) |
| Photos | `photos: []` | hero figures and body photos | F1 |
| Renderer version | `resolveRendererVersion`: upgrade file, build record, `RENDERER_VERSION` | same order | differs only if the pin moves after save |

- F1. `overflow_x_px` is page-level (`documentElement.scrollWidth - clientWidth`, `EXPR_PHONE_HEADER`). The preview has no photos, so a photo that overflows passes at save and fails at review. Nothing in the preview adds overflow the built page lacks. Save pass is necessary, not sufficient. The review measure stays.
- F2. The scratch copy skips `06-images` and `07-build` and is deleted in `pinnedRendererViolations`' `finally` (`LIB/pinned-renderer-check.ts`). The measure must run inside that function, before the delete.
- F3. `serveStatic` (`LIB/static-http.mjs`) resolves `/home` to `home.html`. The home slug is `home` (fixture `homepage-chain/seed/sites/site-1/03-ia/sitemap.json`). The preview can be served as the review serves `dist`.
- F4. Labels and names exist at design time. The spec carries `chrome_path`, `bodies_dir` and `sitemap_path` (`site-design.md` `## Inputs`).

## Q1. Pick (a), with two corrections

Pick: measure the scratch preview's home page with the existing `measurePhoneHeader` and `measureHeaderFit`, judge with `measuredStateFailures`, and print `SITE_PACKAGE_HEADER_FIT: <width>: <failure>`. Run it last, only when every other rule passed, as `checkPackagePagesRender` already runs. Add one line to `SITE_PACKAGE_RULES` (`LIB/site-design.ts`) so the designer reads the rule the checker enforces.

Reason: fit depends on brand text, font metrics, label text and spacing together. Only layout computes it. One measure and one judge already exist.

Cost: one browser launch per clean check run, in the consumer walk, at most 5 design sessions at once (`SKILL.md` phase lane step 3). The design phase now needs `blepsis` and Chromium, which the same walk already needs at review. A missing browser must print a refusal, never pass.

Corrections to the fork text:

- K1. (a) catches 6 of the 7 sites. The phone branch of `measuredStateFailures` judges `brand_clipped`, `overflow_x_px` and `toggle_visible` only. Site 4's mid-word break ("Circulatio / n Notes") makes no overflow and no clip. `label_lines` skips the brand (`isBrand`), and `broken_labels` covers nav links at 1024 and wider. The reviewing model found site 4 from the screenshot. See Q4.
- K2. `measuredStateFailures` lives in `FW/test-audit-satellite-network/scripts/verify-rendered-review.ts`, a 1376-line script that imports audit and status-report code. `_shared` would import a skill script. Move the function to `LIB/` and have the review import it. That file is not a measurement source, so no stored capture goes stale. One test imports it by name (`test/verify-rendered-review.test.ts`).

Rejected:

- (b) CSS rules. The 7 sites had three causes (fixed-width logo, `flex-shrink: 0`, a word break). A rule list is a second definition of "fits" (3a) and a proxy. It refuses layouts that fit and passes ones that do not.
- (c) Renderer-owned layout. `site-design.md` `## Constraints` gives the package the right to style `details.site-menu` and its `summary`. Renderer CSS cannot outrank package CSS without a new cascade rule, a new renderer version and a frozen bundle, and it reaches only sites pinned to that version. Commit `1d1fa3bbe0` (phone-chrome-fit U1, renderer 1.9.3) fixed the pooled chrome this way. The package cutover moved the CSS to the designer and reopened the class. (c) also tells nobody at save.

Pitfalls:

- P1. Site 4's class stays a late catch. Removed by Q4's leaf, or stated as unproven in the leaf.
- P2. A photo overflow still passes at save (F1). Removed by keeping the review measure. No leaf deletes it.
- P3. `chrome.json` labels can change after save. The plan-inputs record holds only `site_name` and `page_paths` (`designPlanInputsDoc`), so prep does not re-emit the design. The review catches it. Named operator question, Q5.
- P4. Fixture packages may not fit at 360. Charting probe: run the measure on the `homepage-chain` seed previews (browser only, not paid).

Leaf: `header-fit-at-save`, no dependency.

## Q2. Pick the review's whole `header` state: 360, 390, 1024, 1440

Reason: the judge is already width-polymorphic, and the review's header widths are one list. A phone-only save needs a second list. The designer also picks the desktop nav form blind (`site-design.md` `## Reading inputs`), so a wrapped or overflowing bar at 1024 is the same late loop at the same price. Cost is two more page loads on the open browser.

Rejected:

- Phone only. It leaves the desktop row to the late sensor. #863 shows no desktop case (`operator`), so this is a judgment on cost, not on observed defects.
- `menu-open`, `nav-groups`, `scrolled`, `anchor`. They need clicks and a JS-off context and are not header fit. They stay with the review. The leaf says they are unproven at save.

Pitfall:

- P5. The widths are literals inside `stateCaptureJobs`, and the phone or desktop choice is the inline `job.width < 1024` in `captureSitePages` (`LIB/satellite-site-capture.ts`). Neither is exported. Sharing them edits a measurement source, which changes `measurementIdentity` and makes every stored capture in a live network recapture at the next review prep (`prepare-rendered-review.ts`, the `capturedInputsCurrent` compare). Copying them is a second home (1a). My pick: export once and accept one recapture. The three sources changed in 34 commits in the last 30 days, so this is routine. No committed test ties a recording to the current hash (grep of `.claude/hooks/tests` and `.claude/workflow/scripts`, 0 hits). Whether stale captures also force paid re-reviews I did not check. Charting probe.

Leaf: same leaf as Q1.

## Q3. Proof rides an existing launch. CLI tests use the seam that already exists

Counts: up to about 45 passing CLI runs sit in the suite, by grep of exit-0 assertions, an upper bound (19 in `check-site-design.test.ts`, 6 in `design-instructions.test.ts`, 5 each in `home-display-render.test.ts` and `package-output-signatures.test.ts`, 10 in `run-fixture-network.ts`). A default launch in each would feed the load loop (6a).

Pick, three parts:

1. The measure and judge are one library function that takes a browser. `pinnedRendererViolations` calls it before the scratch delete.
2. Proof: one case inside `FW/dev-render-satellite/test/package-desktop-nav.test.ts`, which already renders frozen packages and launches browsers. It reuses a launch that file makes. A #863-shaped package (fixed-width logo beside a long label) is refused at 360, and a fitting one passes. No new launch and no new file.
3. The CLI skips the measure under `SATELLITE_REVIEW_CAPTURE_STUB=1`, the seam `prepare-rendered-review.ts` already reads. It prints one stderr line saying fit was not measured. `run-fixture-network.ts` already sets it. The other spawn helpers add it.

Reason: one switch means "this process has no browser". A second env name would be a second seam.

Rejected:

- An opt-in `--measure` flag. A session that omits it passes blind and no script notices.
- A separate header script in the Final gate. Nothing proves the second command ran. The plan-inputs record does not prove it either, because `--network` mode also writes that record for clean sites.
- The measure only in the `--network` pass. One launch per round, but each misfit costs a paid repair dispatch (7 on #863's network) and the pass would need 10 prepare runs it does not make today.
- CLI tests attaching to one shared suite browser. New machinery, and about 200 page loads added to the suite.

Pitfalls:

- P6. The env leaks into a consumer run and the save passes blind. Removed by the stderr line and by the review, which judges the built page with the same function. A leak equals today's behaviour.
- P7. The direct `pinnedRendererViolations` call in `check-site-design.test.ts` must pass no browser. Leaf done-criterion: that file launches none.
- P8. `LESSONS.md` 2026-11-03: hand-written capture fixtures proved impossible states. The proof uses the real emitter's preview, never hand-written header HTML.

Stale recordings: none found for Q1 to Q3. I did not check whether the `homepage-chain` recorded chain replays the site check's printed output. P4's probe covers it.

Leaf: same leaf.

## Questions the fork does not ask

- Q4. Who owns site 4's class? A brand word-split count would use the walk `labelLines` already has (`JS_LABEL_LINES`). It edits `page-measure.mjs` and adds a judged field. The 84 committed phone measures under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review` (`nav-wrap`, `photo-carry`) lack the field and would read "missing field". Those recordings go stale, and the re-record is a paid launch. Under 5a it is its own leaf, cut under N5. It does not depend on `header-fit-at-save`, because the save path gets the field through the shared judge.
- Q5. Should a `menu_label` or nav label change after save re-open the design (P3), or is the review enough? I would leave it to the review.
- Q6. Must phase close prove fit by script, or is the unit's Final gate enough? `verification-gates.json` binds no gate to the site-design route. I say the Final gate is enough, because the review stays as the second sensor.

## Summary

- A1. One leaf, `header-fit-at-save`: measure the prepare preview at 360, 390, 1024 and 1440 with the review's own measure and judge, inside the pinned pass, last.
- A2. Move `measuredStateFailures` to `LIB/`. Export the header widths once from the capture library.
- A3. Proof in `package-desktop-nav.test.ts` on an existing launch. CLI tests reuse `SATELLITE_REVIEW_CAPTURE_STUB`.
- A4. Site 4's mid-word break is outside the measured contract. It needs its own leaf with a paid re-record, or a stated gap.
