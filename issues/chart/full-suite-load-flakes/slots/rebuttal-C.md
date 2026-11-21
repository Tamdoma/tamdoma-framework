# Rebuttal: full-suite-load-flakes (Slot C)

## Mechanisms

- **M2 (`site-design-chain.test.ts`)**: Grouping `site-design-chain.test.ts` tests 1–3 with bare `--timeout` suites hides a structural difference. `test:satellite-network` already uses `chainTest` (`timeout --signal=KILL`) on test 4 (`122d04758`, `107cf6250`) and enforces descendant-kill via `chain-timeout.test.ts`. A bare `test()` timeout left `killed 1 dangling process` (`impeccable-html-captures`, 2026-11-19); tests 1–3 need `chainTest`, not just a `package.json` `--timeout`.
- **M5 (`foundation-split-acceptance.test.ts`)**: Treating M5 as resolved by fixture-only `issues/open/phase-stamp-race/phase-stamp-fixtures` (#740) conflicts with Signpost 3a. Commit `2ec4eb4fa` (2026-11-18) added `handoffMtime < state.phase_entered_at` in `.claude/hooks/validation/validate-phase-sequence.ts` (`currentPhaseDoneLogPath`). Live probe on `/var/tmp` (btrfs, 2026-11-19) hit `mtimeMs < Date.now()` in **178/200 trials** (min `-1.041 ms`). Leaving the validator untouched leaves every fast Linux caller and future test exposed; if kept off route here, record the validator bug as an open follow-up rather than solved.

## Standing rules from earlier operator answers

none

## Options

- **K3(a) (`served-rest-routes.test.ts`)**: Wrong for `.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts`. Unlike `route-buckets.test.ts`, `served-rest-routes.test.ts` builds one fixture and starts one `startLocalEmDash` server in `beforeAll` shared across 9 tests, cleaning up in `afterAll`. Moving disposal into "each test's `finally`" would copy, `bun install`, and boot EmDash 9 times, inflating `framework:verify:rest-a`. Use per-test `finally` in `route-buckets.test.ts`, but a bounded `afterAll` timeout (or explicit teardown budget) in `served-rest-routes.test.ts`.
- **K4(c) (drop `--force`)**: Wrong premise. In `node_modules/astro/dist/cli/server.js` (`background()`), `--force` only calls `stopExistingServer` when `.astro/dev.lock` names a running server; it does not warm Vite/Astro caches. Fresh `createFixtureRoot` dirs have no existing server, so dropping `--force` neither warms starts nor avoids the 30 s cap, and breaks `local-dev.test.ts` test 3 ("when the project already has a server").
- **K4(a) (spawn child + watch Astro lock)**: Missing three constraints: (1) must still stop any existing server before spawning (or test 3 fails), (2) must keep spawning through `bunx astro dev` (not `process.execPath`) or update `local-dev.test.ts` criterion 2 (`toContain("bunx astro dev")`) and `fixture-dispose.test.ts` (`toContain("bunx")`), and (3) must keep a bounded upper deadline (not "no cap") so a hung server fails loud naming `.astro/dev.log`.

## Pitfalls

- Missing: K3(a) applied literally to `served-rest-routes.test.ts` multiplies fixture install/boot cost 9x.
- Missing: K4(a) switching away from `bunx` breaks `fixture-dispose.test.ts` and `local-dev.test.ts` criterion 2.

## Split

- Combining all three M2 suites into one floors leaf is fine only if `site-design-chain.test.ts` tests 1–3 explicitly get `chainTest` (process-tree kill) rather than a bare `package.json` `--timeout`.

## Differ

- "M5 ... moot here": disagrees with Signpost 3a; fixture-only #740 does not remove the live `validate-phase-sequence.ts` coarse-clock defect (178/200 hits on `/var/tmp`, 2026-11-19).
