# Header fit at design save

## Question

Q1 (#863). `check-site-design.ts <site_root>` is the design unit's final gate (`design-satellite-homepage/subroutines/units/site-design.md` `## Final gate`). It runs no browser and has no width rule, so 7 of 10 packages on one network passed it and then failed the rendered review at 360px (toggle pushed past the viewport by 25-66px, one wordmark broken mid-word). The rendered review measures the phone header with `measurePhoneHeader` (`_shared/libraries/page-measure.mjs`, `EXPR_PHONE_HEADER`) on built pages at 360 and 390 (`satellite-site-capture.ts` `stateCaptureJobs`) and judges the measure in `verify-rendered-review.ts` (the `header_fit` branch: `brand_clipped`, `overflow_x_px`, `toggle_visible`; desktop `form`, `wrapped`, `broken_labels`, `overflow_px` at 1024 and wider). The save check already runs the site's pinned frozen renderer in prepare mode on a scratch copy (`pinned-renderer-check.ts` `pinnedRendererViolations` -> `runFrozenPrepare`), which writes a self-contained photo-free preview per sitemap slug (`06-images/preview/<slug>.html`, `preview.css`, fonts, logo; `site-package-render.ts` `renderSitePackage` prepare branch), then deletes the scratch. How does a saved package's header fit become known at save?

- (a) Measure the scratch preview's home page with the existing `measurePhoneHeader` at the review's phone widths and judge it with the same function the review uses (one definition of "fits", signpost 3a), one browser launch per save check, refusal as a `SITE_PACKAGE_*` line.
- (b) Deterministic CSS rules at save (no fixed-width `.site-logo`, no `flex-shrink: 0` on the brand, wrap rules), no browser.
- (c) Renderer-owned header layout that a package cannot break (renderer CSS sizes brand and toggle).

Q2. Which header widths does the save measure cover: the phone widths only (360, 390), or every header width the review measures (360, 390, 1024, 1440, the desktop form included)?

Q3. About ten test files run `check-site-design.ts` as a CLI (`check-site-design*.test.ts`, `design-prep.test.ts`, `run-fixture-network.ts`, `record-homepage-chain.ts` and others). How does the merge suite stay free of browser launches while the save path's measure is still proven?

Q4 (raised by B and C in the exchange). Site 4's wordmark broke mid-word with no overflow and no clip, so the measure in Q1 does not see it (`EXPR_PHONE_HEADER` judges `brand_clipped`, `overflow_x_px`, `toggle_visible`; `label_lines` skips the brand). Who owns that class: a new measured field in its own leaf, a renderer CSS removal, or a stated gap that stays with the review?

### Carries

- Intake: INTAKE.md `## Source: Tamdoma/tamdoma-framework#863`.
- Signposts (session, A's picks): forks/signposts.md. 1a one home per fact; 3a one executable contract every side imports; 4a hooks hold hard guards only; 5a a test exists only as a done-criterion's proof and the leaf deletes what it makes redundant, paid re-records are their own leaves; 6a measured merge reds track host load, nothing adds suite load without need; 8a new walks only.
- Needs: N1 supplied (paid_budget); N5 observed denied (no paid launch from the door).
- Operator instruction (2026-11-23, every chart): remove code and redundancies rather than add; systems view, loops and stocks; learn from earlier merge mistakes; no flaky or redundant tests.
- Opening map: issues/chart/merge-suite-truth/slots/map-merged.md G5. B: call the existing capture at save; CSS rules would be a second definition of fit. C: deterministic CSS rules, because a browser at save feeds the host-load loop.
- Related fork: forks/photo-as-supplied.md (#857).

## Findings

Blind notes slots/header-fit-A.md, -B.md, -C.md; merged slots/header-fit-merged.md; rebuttals -rebuttal-B.md, -rebuttal-C.md (2026-11-23, HEAD cd021adb3d). Tier: better-than-training (HEAD code); #863 is an agent report seen once on one network, its consumer repo is not on this host.

- The prepare preview the save check already renders shows the built page's header bytes except asset hrefs, the font preload set and the photo-free body (A,B,C; `renderSitePackage` both branches). Photo overflow is page-level, so save is necessary, not sufficient; the review measure stays (B).
- The judge `measuredStateFailures` lives in `verify-rendered-review.ts`; save cannot import a skill script, so it moves to `_shared/libraries/` (B,C).
- Header widths are literals in `satellite-site-capture.ts` `stateCaptureJobs` and the phone/desktop split appears twice. That file is a measurement source: changing it changes `measurementIdentity`, so live captures recapture at the next review prep and those sites' reviews go stale and need a paid re-review in the consumer walk (B R3). No committed test ties a recording to the current hash (B; A verified `run-fixtures.ts`).
- About 45 passing CLI runs of `check-site-design.ts` sit in the suite (B, upper bound); `run-fixture-network.ts` spawns it with a `childEnv` that does not carry the review stub (B R1, C), inside `cheap` under a 75 s limit (C). `record-homepage-chain.ts` deletes the stub only before review capture (C).
- `package-desktop-nav.test.ts` launches a browser per test and never spawns the CLI (C), and runs under a 30 s limit (B): not the proof home.
- Site 4: `styles.ts` gives the whole `.text-role-heading` and `.text-role-body` roles `overflow-wrap: anywhere`; the renderer has no brand hook (`{{site.name}}` prints plain text), so a renderer reset cannot target the brand and would turn breaks into overflows on long heading words; it also needs a new renderer version (B). A brand word-split field via `JS_LABEL_LINES` would make the 84 committed phone measures under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review` miss a judged field, so those recordings need a paid re-record (B,C).

## Charting proofs

- 2026-11-23, A, free. Command: `bun <scratchpad>/probe/header-probe.ts site-1:site-1 site-2:site-2 site-2:site-2-repair` (scratch script, deleted after). Inputs: `homepage-chain/seed/sites/<site>` plus `seed/00-network`, `recordings/s1-display-copy/<site>/04-content/home-display.json`, package from `homepage-chain/site-packages/<pkg>`; `renderSitePackage` prepare (source renderer 1.18.1) on a tmp copy; `serveStatic` over `06-images/preview`; one `launchIsolatedBrowser` (local Chromium, no account); `measurePhoneHeader` at 360 and 390, `measureHeaderFit` at 1024 and 1440 on `<home slug>.html`; judged by `measuredStateFailures("header", measured, width)`. Result: 12 measures, no failure (site-1, site-2: form collapsed, overflow 0, toggle visible). Cleanup: tmp copies removed, browser runtime removed (logged). Limits: source renderer, not the frozen bundle `runFrozenPrepare` spawns; does not prove the CLI wiring, the scratch lifetime inside `pinnedRendererViolations`, or that a misfitting package is refused.

## Taken

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4c.

1a. Measure the scratch prepare preview's home page at save with the existing `measurePhoneHeader` / `measureHeaderFit`, served over `serveStatic`, one browser launch per single-site save run, judged by `measuredStateFailures` moved to `_shared/libraries/` and imported by both the save check and `verify-rendered-review.ts` (the review's private copy removed). Runs last, only when every other rule passed, inside `pinnedRendererViolations` before the scratch delete; never in `--network` mode. A failed browser launch refuses loudly. Refusal line `SITE_PACKAGE_HEADER_FIT: <width>: <failure>`, and one rule line in `SITE_PACKAGE_RULES` so the designer reads what the checker enforces. Decided by signpost 3a (one executable definition of fit) and the operator's "fix where the problem is". Rejected: (b) CSS rules, a second and incomplete definition of fit (3a); (c) renderer-owned layout, the package owns header CSS by contract and renderer 1.9.3 already tried it.

2a. Every header width the review measures (360, 390, 1024, 1440), from one exported list the capture library, the review and the save check import (1a one home). Cost: editing the capture library changes `measurementIdentity`, so a live network re-entering review recaptures and re-reviews its sites once (paid in the consumer walk); measurement sources changed in 34 commits in 30 days, so this rides changes that already happen. Rejected: phone only (splits one contract); a second list in the new module (C's first position, withdrawn: two lists drift).

3a. The CLI measures by default. The existing `SATELLITE_REVIEW_CAPTURE_STUB=1` (one switch for "this process has no browser") skips the measure and prints one stderr line saying fit was not measured. Every CLI spawn helper in the suite sets it, `run-fixture-network.ts` design-check spawns included, so `cheap` launches no browser; `record-homepage-chain.ts` deletes it before its design check. Proof: one test file in the `test:homepage-design` lane runs the CLI unstubbed twice on real prepare output, a #863-shaped package (fixed-width logo beside a long menu label) refused with a `SITE_PACKAGE_HEADER_FIT` line at 360, and a fitting package passing (2 launches, 0 in `cheap`). The judge's cases on measured JSON stay where they are. Decided by signposts 5a and 6a. Rejected: a new env name or `--no-browser` flag (a second seam; a flag in the usage text a failing designer could add); a case in `package-desktop-nav.test.ts` (never spawns the CLI, 30 s lane); a grid of library cases on a shared browser (the judge is already proven on measured JSON).

4c. Stated gap. A mid-word brand break with no overflow and no clip is not measured at save; it stays with the review model, which caught it on #863. The header-fit leaf states it unproven. The measured-field route (B) needs a paid re-record of the committed rendered-review recordings, which cannot be proven at charting while N5 is denied, so it is cut: Off route, and #863 stays open for that part. Rejected: a renderer reset of `overflow-wrap` (C), because the renderer has no brand hook and the reset turns breaks into overflows on long heading words (B's evidence).

Binding avoidance mechanisms: measure last and single-site only; loud refusal on a missing browser; serve over http, never `file://`; the stub set in every CLI spawn helper and deleted in `record-homepage-chain.ts`; the proof runs the real emitter's preview, never hand-written header HTML (LESSONS 2026-11-03); no `expect().rejects` around browser promises (LESSONS 2026-11-21).

Standing consultant dissent: C on 4 (renderer reset over a stated gap); C on 3 proof shape (library cases on a shared browser besides the CLI runs). B and C both read N5 as blocking leaf re-records; A's reading: N5 blocks the door's charting probe, and the cut follows from the unproven operation, not from the leaf's own budget.

Gives up: site 4's class at save; zero recapture on live networks.
