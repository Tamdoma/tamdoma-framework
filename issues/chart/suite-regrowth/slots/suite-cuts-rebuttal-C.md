# Rebuttal: suite-cuts (slot C)

Date: 2026-11-21 · Disagreement-only rebuttal to `slots/suite-cuts-merged.md`.

## Q1 history walk
none

## Q2 what a test may change
- **Overbroad red-first rule (`each changed test shown red once against the fault it guards (B)`)**: Accept for tests whose wait or assertion boundary changes (injected short bound, deleted sleep, or product fix). Disagree for pure read-only setup sharing (`fontFixtureSite()` in `chain-capture-private-browser.test.ts`) or pooling ~30 unchanged `runGate()` calls in `hero-first-paint/run.js`: fault-injecting 30+ untouched cases is unnecessary toil not required by `standing-design.md` (`### Standing design lines`, which requires red-first for a bug fix or new behavior, not unchanged case orchestration). Consequence: narrow red-first to changed wait/assertion boundaries so Leaf 3 doesn't waste agent turns mutating 30 intact cases.
- **Missing pitfall (C)**: Pooling `hero-first-paint/run.js` cases races on the shared `EFFECTIVE_TRACE_DIR` (`dev-build-astro/test/hero-first-paint/run.js:17-18,189,285`, where `font-shift` and `sentinel-stops-pairs` delete and scan trace zips). Consequence: each pooled case must get its own `FIRST_PAINT_TRACE_DIR` temp dir or parallel cases will flake intermittently.
- **Minor tag misattribution**: `share only read-only artifacts, never a live browser or server (B,C)` — C only specified sharing read-only fixture builds (copying mutable dirs to scratch); the explicit "never a live browser or server" prohibition was B's (acceptable, just B-only).

## Q3 spread
- **Missing question (C)**: When `test:audit-satellite-network`'s `&&` chain (`package.json:36`) is split into `:fixtures` and `:unit` as two direct core members, the leaf must decide whether `test:audit-satellite-network` stays as a convenience alias outside `core` without tripping `verify-aliases.test.ts:618` (`findAliasConflicts`) or orphaned-script checks. Consequence: leaves need an explicit pin/alias plan so `verify-aliases.test.ts` stays green.

## Q4 wiring checks to cheap
none

## Q5 regrowth guard (X1)
- **Disagree with pure (c) (`nothing new in framework... delete the overrides raised to fit the slow path (B)`)**: Deleting inflated overrides (`600000` in `admin-factory-update/test/*.fixtures.ts`, `300000` in `deploy-core.test.ts`) is right and should be adopted, **but** it does not catch regressions that never raise a timeout override.
  - **Evidence**: `dev-build-astro/test/hero-first-paint/run.js` grew **54 → 132–210 s** and `test-audit-satellite-network/test/run-fixtures.ts` grew **90 → 162 s** with zero timeout overrides raised (neither script has any outer timeout at all). Likewise `bun test --timeout=` is per-test, not per-script, so adding new tests (`test:emdash-routes` +93 s, `test:consent-ad-signals` +46 s, `test:audit-live-site` +32 s) never trips a per-test cap. Akrogon's alarm only fires *after* a slow leaf enters the merge line and is non-blocking (`akrogon/src/verify.ts:613`, `attention: false`).
  - **Consequence**: Keep **(a)** for whole-script ~3× loaded ceilings (`timeout -k 10s` with `SIGTERM`, well above M4's 1.4× host variance) on the heavy script runners (`test:factory-update`, `test:sb-hero-first-paint`, `test:audit-satellite-network:fixtures`) **plus** adopt B's deletion of inflated per-test/per-spawn overrides, **plus** carry akrogon's `decideSlow` fix to `merge-lanes`.

## Q6 leaves and proof (X2, X3)
- **X2 — Disagree with pure arithmetic + own merge run as the sole loaded test (B)**:
  - **Evidence**: `issues/closed/merge-verify-time/verify-lane-balance/implementation/report.md` (`## Iteration notes`, 2026-10-28) proved on this host that an arithmetically balanced `v1` layout caused `test:variant-parity` to flake under the `t=0` parallel burst and inflated moved lanes by +5–25%, taking three layout iterations (`v1 → v3`) to get a clean green run. Testing the rebalanced layout for the first time *inside the merge line* risks blocking the merge queue with a red round, conflicting with signpost 1a (`signposts.md` `## Taken`: fastest first-entry-to-landed, failed rounds included) and the 2026-10-19 keep-rule (`suite-reshape/forks/lanes.md` `## Taken`).
  - **Consequence**: Split the difference cleanly — skip a redundant *before* full run in the rebalance leaf (use the post-merge `Done in` logs from Leaves 1–4 as the recorded before-baseline, 0 extra PC load), and run **one** loaded `framework:verify:cheap` + `framework:verify:core` pass on the rebalanced `package.json` before entering merge.
- **X3 — Accept B's split**: Splitting `emdash-kit` waits and `cf-workers-deploy` waits into separate leaves is better than combining them, because `deploy-core.test.ts:8674`'s 128 s stall is unprofiled and may be a product bug in `deploy-core.ts` that should not delay the straightforward `emdash-kit` cut.
