# Plan: browser-lane-pool

Synthesis by A, debate no, from brief.md and design.md on base 287d22b1d (includes shared-test-browser).

## Read first
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts:547-567` (capture stage, one `launchIsolatedBrowser`), `:617-711` (Playwright stage, one `launchTestBrowser`)
- `.claude/skills/_shared/libraries/page-measure.mjs:32-34,509` (`launchStats`, successful launches only)
- `.claude/skills/_shared/libraries/browser-owner/index.mjs:97-104` (`launchTestBrowser` calls `chromium.launch` once)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:589,736-754` (one shared launch, `SELF_TEST_CONCURRENCY = 4`)
- `.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts` (launch counts `{inProcessLaunches:2, spawnedLaunches:1}`)
- `.claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts:35` (`workers: 1`)
- shared-test-browser report, wall times: site-nav ~109 s on one browser per stage vs ~156 s on 10 browsers.

## State at base
shared-test-browser already moved all three lanes to one browser per stage. The pool values are already fixed in code. One proof is hollow. In site-nav's Playwright stage, `pwLaunches` is a local counter incremented once by hand, at `site-nav-e2e-run.ts:644-647`. A second `launchTestBrowser` call would leave `browser.pw_launches` green.

## Decisions
- D1. site-nav pool value is 1 per browser stage: capture 1 (`launchIsolatedBrowser`) and Playwright 1 (`launchTestBrowser`), so the normal path launches 2. More than one is not chosen. The only measurement, 1 browser at ~109 s against 10 at ~156 s, favours the smaller pool, and capture time is dominated by the spawned blepsis subprocess per op (`site-nav-e2e-run.ts:551-554`). This leaf re-measures the lane wall time at value 1 and reports it.
- D2. variant-review keeps one shared launch with `SELF_TEST_CONCURRENCY = 4`, plus the one spawned-CLI integration case. emdash-kit keeps `workers: 1`. No env, CLI or config concurrency input is added to any of the three lanes.
- D3. `browser.pw_launches` counts real launches. Stage 7 passes `launchTestBrowser` a `chromium` wrapper whose `launch` increments `pwLaunches`. The check runs after the stage, so every launch in the stage is counted.

## Units (serial-solo, one wave)
- U1 (W1). Owns `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts`. Shared test resource: none beyond the lane's own fixtures. Depends on nothing. Implements D3.

Docs: no agent or human doc is affected. The pool values are unchanged.

## Criteria to proof
| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
| --- | --- | --- | --- | --- |
| 1 site-nav fixed pool, lane passes, value/launches/wall time reported | `bun test --timeout=620000 ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` (checks `browser.capture_launches=1`, `browser.pw_launches=1`, `browser.capture_contexts=10`), wall time from the run | a second browser launch in either stage, a lane failure | minutes | change to site-nav-e2e-run.ts, satellite-site-capture.ts, page-measure.mjs, browser-owner |
| 1 deliberate break | a temporary second `launchTestBrowser` in stage 7 turns `browser.pw_launches` red. Revert after. | a hollow launch count | minutes | change to D3 code |
| 2 variant-review and emdash-kit on fixed values, lanes pass, no concurrency input | `bun run test:variant-review`, `bun test --timeout=620000 ./.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts`, `bun run test:e2e:emdash-kit`, plus a source read in the report that no `CONCURRENCY` or `workers` env/CLI input exists | relaunch per case, a lane failure, an added knob | minutes | change to those lanes |
| 3 checks | `akrogon run-check` for `test_changed` and `cheap`, one at a time | regressions | minutes | any commit |

## Planned test red
D3's planned test is the existing check `browser.pw_launches` made real. Red is shown by the deliberate break on the D3 code. On base the same break leaves the check green, which proves the old count was hollow. Both outputs are recorded below.

Red output (deliberate second `launchTestBrowser` in stage 7):
- Base 287d22b1d: `1 pass, 0 fail` in 99 s, so the old count stayed green (`implementation/check-site-nav-break-base-1791978912106-3112527.log`).
- D3 commit 02f60aa93: `error: ASSERT browser.pw_launches: launches=2`, `0 pass, 1 fail` (`implementation/check-site-nav-break-d3-1791979019657-3565405.log`). The break was reverted, and the green run passed `1 pass` in 92 s (`implementation/check-site-nav-green-1791979117882-3817950.log`).
