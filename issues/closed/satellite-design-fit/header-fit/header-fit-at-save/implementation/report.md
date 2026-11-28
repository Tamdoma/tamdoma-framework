# Implementation report: header-fit-at-save

Slot A, delegated run (2+1 waves). Base `915c373d08` (refreshed from `f92ad6b21e` mid-pass; prior base `19961bcb83` at plan). Head `aeb7a96e85`.

## What landed

- `test(header-fit-at-save)` `7227dadc81` (planning commit, tests first) + `f27a25451c` — criterion tests in `.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts`, added to `test:homepage-design` in `package.json`.
- `e4239e5f34` (worker u1): new `_shared/libraries/measured-state-failures.ts` with `measuredStateFailures` moved verbatim from `verify-rendered-review.ts` (review imports it back, private copy deleted); `HEADER_MEASURE_WIDTHS = [360, 390, 1024, 1440]` exported from `satellite-site-capture.ts`, folded into `stateCaptureJobs` and `requireMeasuredJudged`'s `< 1024` filter; `SATELLITE_REVIEW_CAPTURE_STUB=1` seated in every save-check spawn helper (`check-site-design*.test.ts` helpers, `site-design.test.ts`, `design-instructions.test.ts`, `home-display-render.test.ts`, `package-output-signatures.test.ts`, `run-fixture-network.ts` `execChainDesignCheck` childEnv) plus the in-process `pinnedRendererViolations` call scoped; `runCheck` in the two check-site-design test files asserts stdout only.
- `3fdb27b1cc` (worker u2): one `SITE_PACKAGE_HEADER_FIT` line in `sitePackageRules()`.
- `aeb7a96e85` (worker u3): `pinnedRendererViolations(siteRoot, skillDir?, opts?)` gains `measureHeaderFit`; `check-site-design.ts` calls it after the live rules with `measureHeaderFit: violations.length === 0`, so the measure runs last on a clean pass only, inside the scratch lifetime, served over `serveStatic` with one `launchIsolatedBrowser`, `SITE_PACKAGE_HEADER_FIT: <width>: <failure>` per failing width, one stub stderr line, and launch failures surface as `RENDER_CHECK_FAILED: BROWSER_UNAVAILABLE …`.

## Deviations from plan

- Test staging correction (A's exception): the first `stageMisfit` produced a wrapping header the judge rightly accepts — verified by direct measure (brand_clipped false, overflow 0). Staged the real #863 chrome CSS (nowrap flex header, `max-width:none` logo, nowrap `.menu-label`); reproduced `overflow_x_px 645` + `toggle_visible false` at 360 before committing `f27a25451c` with `Test-Change:` trailer. This surfaced via a worker question mid-wave; answered with the corrected staging copied into the worktree.

## Commands and results

| Check | Command | Result |
|---|---|---|
| header-fit-tests-red (planning) | `bun test --timeout=70000 ./.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts` | 1 pass / 3 fail (intended red) — log `implementation/check-header-fit-tests-red-*.log` |
| header-fit-tests | same, committed head | 4/4 pass — `check header-fit-tests: 0` |
| homepage-design-lane | full `test:homepage-design` file set | 262/262 pass — `check homepage-design-lane: 0` |
| verify-review-tests | `verify-rendered-review.test.ts` + `satellite-site-capture.test.ts` | 35/35 pass — `check verify-review-tests: 0` |
| render-satellite-lane | `bun test ./.claude/skills/dev-render-satellite/test/` | 338/338 pass — `check render-satellite-lane: 0` |
| fixture-network | `timeout 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | all PASS, 353 files 0 mismatches — `check fixture-network: 0` |
| worker runs (u1/u2/u3) | briefs 1-3 targeted commands in their worktrees | all green, folded above |
| akrogon verify | committed head `aeb7a96e85` | **green** — cheap suite receipt |

## Done-criteria evidence

1. Misfit refused naming 360: `SITE_PACKAGE_HEADER_FIT: 360: overflow_x_px is 645` (+ toggle_visible false) — planned test green.
2. Fitting package passes unstubbed: planned test green.
3. One judge (`measured-state-failures.ts`) and one width list (`HEADER_MEASURE_WIDTHS`) imported by capture, review, save — diff + review tests green.
4. Stub skips with one stderr line; every suite caller sets it — planned test + caller diff + `cheap`-lane fixture chain green.
5. Unresolvable browser refuses `BROWSER_UNAVAILABLE`, exit 1 — planned test green.
6. Rules text carries the rule once — rules-context tests green, single occurrence verified.

## Limitations / unverified

- Stated leaf limitation (design 4c): mid-word brand break with no overflow/clip stays unmeasured at save; lives with the rendered review. `#863` site 4 stays open.
- `measurementIdentity` rehashes once on this byte change — a live network re-entering review recaptures/re-reviews once (accepted in design 2a).
- No unverified criteria; no paid operations; no env names required.
