# Design: header-fit-at-save

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### header-fit-at-save (forks/header-fit-at-save.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4c.

1a. Measure the scratch prepare preview's home page at save with the existing `measurePhoneHeader` / `measureHeaderFit`, served over `serveStatic`, one browser launch per single-site save run, judged by `measuredStateFailures` moved to `_shared/libraries/` and imported by both the save check and `verify-rendered-review.ts` (the review's private copy removed). Runs last, only when every other rule passed, inside `pinnedRendererViolations` before the scratch delete; never in `--network` mode. A failed browser launch refuses loudly. Refusal line `SITE_PACKAGE_HEADER_FIT: <width>: <failure>`, and one rule line in `SITE_PACKAGE_RULES` so the designer reads what the checker enforces. Decided by signpost 3a (one executable definition of fit) and the operator's "fix where the problem is". Rejected: (b) CSS rules, a second and incomplete definition of fit (3a); (c) renderer-owned layout, the package owns header CSS by contract and renderer 1.9.3 already tried it.

2a. Every header width the review measures (360, 390, 1024, 1440), from one exported list the capture library, the review and the save check import (1a one home). Cost: editing the capture library changes `measurementIdentity`, so a live network re-entering review recaptures and re-reviews its sites once (paid in the consumer walk); measurement sources changed in 34 commits in 30 days, so this rides changes that already happen. Rejected: phone only (splits one contract); a second list in the new module (C's first position, withdrawn: two lists drift).

3a. The CLI measures by default. The existing `SATELLITE_REVIEW_CAPTURE_STUB=1` (one switch for "this process has no browser") skips the measure and prints one stderr line saying fit was not measured. Every CLI spawn helper in the suite sets it, `run-fixture-network.ts` design-check spawns included, so `cheap` launches no browser; `record-homepage-chain.ts` deletes it before its design check. Proof: one test file in the `test:homepage-design` lane runs the CLI unstubbed twice on real prepare output, a #863-shaped package (fixed-width logo beside a long menu label) refused with a `SITE_PACKAGE_HEADER_FIT` line at 360, and a fitting package passing (2 launches, 0 in `cheap`). The judge's cases on measured JSON stay where they are. Decided by signposts 5a and 6a. Rejected: a new env name or `--no-browser` flag (a second seam; a flag in the usage text a failing designer could add); a case in `package-desktop-nav.test.ts` (never spawns the CLI, 30 s lane); a grid of library cases on a shared browser (the judge is already proven on measured JSON).

4c. Stated gap. A mid-word brand break with no overflow and no clip is not measured at save; it stays with the review model, which caught it on #863. The header-fit leaf states it unproven. The measured-field route (B) needs a paid re-record of the committed rendered-review recordings, which cannot be proven at charting while N5 is denied, so it is cut: Off route, and #863 stays open for that part. Rejected: a renderer reset of `overflow-wrap` (C), because the renderer has no brand hook and the reset turns breaks into overflows on long heading words (B's evidence).

Binding avoidance mechanisms: measure last and single-site only; loud refusal on a missing browser; serve over http, never `file://`; the stub set in every CLI spawn helper and deleted in `record-homepage-chain.ts`; the proof runs the real emitter's preview, never hand-written header HTML (LESSONS 2026-11-03); no `expect().rejects` around browser promises (LESSONS 2026-11-21).

Standing consultant dissent: C on 4 (renderer reset over a stated gap); C on 3 proof shape (library cases on a shared browser besides the CLI runs). B and C both read N5 as blocking leaf re-records; A's reading: N5 blocks the door's charting probe, and the cut follows from the unproven operation, not from the leaf's own budget.

Gives up: site 4's class at save; zero recapture on live networks.

Exclusions: photos-render-as-supplied owns the photo rule; this leaf touches `site-design.ts` only for the rules line.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the #863-shaped refusal is the proven bug (fails before) at the real CLI boundary on real prepare output; the passing run is the known-good case. No hand-written header HTML (LESSONS 2026-11-03), no `expect().rejects` around browser promises (LESSONS 2026-11-21). The tests run in the `test:homepage-design` lane, never in `cheap`. A's free charting probe measured the committed `homepage-chain/site-packages` site-1, site-2, site-2-repair on the source renderer's prepare preview: 12 measures, no failure, so the existing fixture packages fit. No paid launch, no re-record.

## Held disagreements

- not a decision, the decision stands. Against 4c (stated gap for #863 site 4): reset `overflow-wrap` on header brand text in `styles.ts` `packageStylesheetLines` for new renderer versions instead. Raised by C (slots/header-fit-rebuttal-C.md); answered against by B's evidence (no brand hook, the role-wide rule turns breaks into overflows). State: unanswered by the operator.
- not a decision, the decision stands. Against 3a's proof shape: add library cases on one shared browser besides the CLI runs. Raised by C (slots/header-fit-rebuttal-C.md). State: unanswered by the operator.

## Leaf architecture

- Sources: none. #863 is a partial match: this leaf covers sites 1-3 and 5-7 (overflow, clip, toggle); the site 4 mid-word brand break is Off route in the chart and #863 stays open for it (B,C).
- Unproven at save, stated: a mid-word brand break with no overflow or clip, `menu-open` and other review-only states, and page-level photo overflow; they stay with the rendered review (C).

- Owned surfaces: `_shared/scripts/check-site-design.ts`; `_shared/libraries/pinned-renderer-check.ts` (measure inside the scratch lifetime); a new `_shared/libraries/` home for the judge; `_shared/libraries/satellite-site-capture.ts` (exports the width list `stateCaptureJobs` uses, so the list stays inside `MEASUREMENT_SOURCE_FILES`) (B); `test-audit-satellite-network/scripts/verify-rendered-review.ts` (imports the judge, and `requireMeasuredJudged` reads the phone widths from the list in place of its `[360, 390]` literal) (C); `test-audit-satellite-network/test/verify-rendered-review.test.ts` (imports the judge from its new home) (B); `_shared/libraries/site-design.ts` (`sitePackageRules` line); suite callers of the save check, `check-site-design.test.ts` and `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` included. `record-homepage-chain.ts`: no edit (B).
- Measurement identity: `satellite-site-capture.ts` is hashed by `measurementIdentity()`, so a live network re-entering review recaptures once and its reviews go stale (paid re-review in the consumer walk). Stated in the leaf, accepted in the Taken pick. No committed test compares a recording to the live hash.
- The phone or desktop split (`job.width < 1024` in the capture library, `width >= 1024` in the judge) reads from the same list.
- Open for the plan: at HEAD `check-site-design.ts` awaits `pinnedRendererViolations` before `validateSitePackage` and the other rules, so the measure cannot run last from inside it as written. Name how the measure runs only after every other rule passed (the prepare call moves after them, or the scratch handle is returned and deleted in the CLI's `finally`), keeping the pin-resolution refusal tests green (B,C).
- Open for the plan: how the home page file is named in the preview (`<home slug>.html`).
- Open for the plan: a design session meets a browser-launch refusal it cannot fix: `site-design.md` and `site-design-repair.md` `## Final gate` say fix every printed violation until exit 0, no satellite walk step installs Chromium, and `attemptLaunch` throws `BrowserUnavailableError` naming `bun playwright install chromium`. Name what the session does with that refusal, and whether `design-prep.ts` checks for the browser before it emits units; any edit to those files joins owned surfaces (B).
- Open for the plan: how the browser-failure test makes the launch fail without a real browser change (`page-measure.mjs` reads `CDP_BROWSER_BINARY`, then `CHROME_PATH`).
- Open for the plan: the full list of suite callers of the save check, spawned and in process, and that each sets the stub in the env it runs with (B).
