# Plan: suite-load-floors

Base: `52fa96c1d63be3e8a0aa13a02ae6cd9c40efc6ca`. Worktree: `/home/ivan/.akrogon/worktrees/framework/suite-load-floors`. bun 1.4.4.

## Read first

- `package.json` lines 44 (`test:technical-page-inventory`), 130 (`test:satellite-network`), 184 (`framework:verify:core`), 200 (`test:homepage-design`). Existing `--timeout=N` scripts (lines 8, 27, 53-55) show the flag placement.
- `.claude/workspaces/seo/satellite-network/test/chain-test.ts` (the helper), `site-design-chain.test.ts` (test 4 is the pattern), `chain-timeout.test.ts` (guards the tree kill).
- `learnings/LESSONS.md` lines 184 (nested `--isolate` zombie stall under `--sequential`) and 273 (child `bun test` hides `(pass)` lines; read junit).
- `docs/reference-index.md` was checked: no doc covers test timeouts or `chainTest`.

## Decisions

- D1. Floor value rule: each script's `--timeout` is 2x the slowest single case in that script's measured throttled run (15% CPUQuota, `--timeout=600000`), rounded up to the next 5 s. The slowest case, not only the named one, so the floor covers the whole script it applies to. 2x headroom: the 15% quota is harsher than the 2026-11-19 merge load (the cases took 5.0-5.7 s there and 20-34 s here), and 2x keeps a real hang visible within about a minute. Source: the operator's 2026-10-10 rule (per-suite floors from measured runs).
- D2. `test:technical-page-inventory` becomes `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/`. Slowest case 20.70 s (the named criterion 1 case) x2 = 41.4 s, rounded to 45000.
- D3. `test:homepage-design` gets `--timeout=70000` after `--isolate`, paths unchanged. Slowest case 33.99 s (`one two-cycle sequence: display-copy redispatch ...`) x2 = 68.0 s, rounded to 70000. Named cases measured 28.30 s (redesign) and 21.10 s (criterion 1).
- D4. site-design-chain tests 1-3 change from `test(name, fn)` to `chainTest(import.meta.path, name, fn, limitMs)`, body unchanged. Per-test limits from their own measured throttled durations through `chainTest`: test 1 17.01 s -> 35_000, test 2 12.50 s -> 25_000, test 3 14.50 s -> 30_000. `test` is dropped from the `bun:test` import because nothing else uses it. Each gets one short comment stating the measured duration and the rule, in test 4's style.
- D5. LESSONS 184 risk (design asks the plan to check it): traced, not blocking. `test:satellite-network` runs directly in `framework:verify:core`, which is `bun run --parallel`, not `--sequential`. The same lane already runs eight `chainTest` cases (chain-recorded-audit x5, chain-evidence-replay, site-design-chain test 4, site-nav-routes). Tests 1-3 add three more of the same mechanism. The unthrottled head run of `bun run test:satellite-network` in V4 observes a stall if one happens.
- D6. Not changed: test 4's 12_000 limit and the other `chainTest` limits. Test 4 times out under the throttle at base (12.10 s, `CHAIN_TEST_FAILED ... exit null`). The design leaves it out of scope, and criterion 2 judges named cases only.
- D7. No new test file. The criteria are proven by the existing named cases run through the changed scripts and file under the throttle. Each one's red is the throttled base run below. No test commit precedes product code because no test is added.

## Done-criterion observations

Throttle prefix `T` = `systemd-run --user --scope -q -p CPUQuota=15%`. The quota is 15 (no other quota was needed: every named case is red at base). Per-case results are read from junit (`--reporter=junit --reporter-outfile=<file>`), never from console `(pass)` lines (LESSONS 273). Helper used at planning: a junit reader printing each named case's time and state. Any equivalent reader works.

### Criterion 1 (technical-page-inventory and homepage-design floors)

- Boundary: the `package.json` script as `bun run` executes it, with the bun test runner's per-case timeout.
- Before: the three named cases time out at the 5000 ms default under the throttle. After: they pass under D2/D3 floors.
- Product failure it catches: a merge-verify red on a load spike (2026-11-19, 5,001-5,652 ms).
- Commands:
  - Base red (done at planning): `akrogon run-check --name base-throttled-tpi -- T bun run test:technical-page-inventory --reporter=junit --reporter-outfile=<x>` and the same for `test:homepage-design` (`base-throttled-hd`).
  - Head green (implement): the same commands at head with labels `head-throttled-tpi` and `head-throttled-hd`. Judge the named cases only.
  - Head unthrottled (implement): `akrogon run-check --name head-tpi -- bun run test:technical-page-inventory` and `head-hd -- bun run test:homepage-design`, both exit 0. An unthrottled red in an untouched case is reported by name and does not fail the criterion.
- Size: tpi about 1-2 min throttled, hd about 9-14 min throttled, under 2 min each unthrottled. Rerun trigger: any edit to the two scripts or the named test files.
- Conditions checked:
  - "Time out at 5000 at base." Shown red (below).
  - "Pass at head under the new floor." A per-test explicit timeout would override the script flag. Traced: none of the three named cases passes a third argument to `test()` (`ingest-spider-findings.test.ts:688-722`, `design-prep.test.ts:1683-1715`, `2081-2123`). So the script flag governs them.
  - The `--timeout` flag position: bun reads it anywhere before or after paths (measurement runs appended `--timeout=600000` after the paths and junit showed 20-34 s cases passing). Placing it after `--isolate` as other scripts do is fine.
- Base red evidence (planning, 2026-11-19, host load 33 at start):
  - `check base-throttled-tpi: 1 .../implementation/check-base-throttled-tpi-1795112789318-761767.log`. junit: criterion 1 case `5.204s FAIL test timed out`.
  - `check base-throttled-hd: 1 .../implementation/check-base-throttled-hd-1795113292556-761768.log`. junit: redesign case `5.097s FAIL test timed out`, criterion 1 case `5.001s FAIL test timed out`.
- Measured throttled durations (planning, `--timeout=600000`, both exit 0):
  - `check measure-throttled-tpi: 0 .../implementation/check-measure-throttled-tpi-1795113390531-956029.log`. Named 20.702 s. Slowest case 20.702 s. Floor 45000.
  - `check measure-throttled-hd: 0 .../implementation/check-measure-throttled-hd-1795114115622-956030.log`. Named 28.304 s and 21.098 s. Slowest case 33.994 s. Floor 70000.

### Criterion 2 (site-design-chain tests 1-3 via chainTest)

- Boundary: the site-design-chain file run alone by the runner, with `chainTest`'s nested `bun test --isolate` under `timeout --signal=KILL`.
- Before: test 2 times out at 5000 under the throttle. After: tests 1-3 pass through `chainTest` at D4 limits.
- Product failure it catches: a merge red on load, plus a dangling child (`killed 1 dangling process`, 2026-11-19) when a bare `test()` times out mid-spawn.
- Commands:
  - Base red (done at planning): `akrogon run-check --name base-throttled-sdc -- T bun test --isolate ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts --reporter=junit --reporter-outfile=<x>`.
  - Head green (implement): same command at head, label `head-throttled-sdc`. Judge tests 1-3. Test 2 is the named case. Test 4 may fail (D6).
  - Head unthrottled (implement): `akrogon run-check --name head-satnet -- bun run test:satellite-network`, exit 0. The known assemble-parity intermittent or any other untouched-case red is reported by name and does not fail the criterion.
- Size: about 1 min throttled, a few minutes unthrottled. Rerun trigger: any edit to `site-design-chain.test.ts` or `chain-test.ts`.
- Conditions checked:
  - "Tests 1-3 run through `chainTest` at a sized limit, so a timeout kills the child tree." Decision D4 could break this by leaving a bare `test()` or a limit the helper does not enforce. Case: a temporary edit setting test 2's `chainTest` limit to 3_000 under the throttle. Red output: `check break-sdc-limit: 1 .../implementation/check-break-sdc-limit-1795114155135-1376013.log`. junit: `3.007s FAIL CHAIN_TEST_FAILED: a broken fixture package halts the chain at chain-per-site-design-check exit null`. The nested run was killed by the helper's deadline, not by bun's 5000 default. The edit was discarded (worktree clean).
  - Tree kill of grandchildren: a property of `chainTest` itself, identical for every caller and guarded by `chain-timeout.test.ts` (runs in `test:satellite-network`, so V4 covers it).
  - The inner worker's own bun timeout: `chainTest` registers the same `test(name, fn, limitMs + 1_000)` in the worker, so the inner 5000 default does not apply. Observed: tests 1-3 passed at 12.5-17.0 s through `chainTest` in the measurement run.
  - `-t` filter matching: `chainTest` anchors the escaped name with `$`. No other case name in the file ends with any of the three names. Observed in the break run: the other three cases were skipped.
- Base red evidence: `check base-throttled-sdc: 1 .../implementation/check-base-throttled-sdc-1795112782659-761769.log`. junit: test 1 `5.096s`, test 2 `5.210s`, test 3 `5.193s`, all `FAIL test timed out`. Test 4 `12.097s FAIL CHAIN_TEST_FAILED ... exit null`.
- Measured throttled durations (temporary D4 shape with 600_000 limits, discarded): `check measure-throttled-sdc: 1 .../implementation/check-measure-throttled-sdc-1795113370625-956031.log` (exit 1 only from test 4, D6). Test 1 17.007 s, test 2 12.497 s, test 3 14.497 s.

Log paths are under `/home/ivan/Work/infra/tamdoma/framework/issues/open/full-suite-load-flakes/suite-load-floors/implementation/`. A first base attempt failed before running tests because the fresh worktree had no `node_modules` (`Cannot find package 'js-yaml'`). Its logs were removed, setup (`bun install --frozen-lockfile --backend=copyfile`) was run, and the runs above are the valid ones.

## Waves

Wave 1 (two independent units, disjoint paths, no shared fixture):

- U1. Owns `package.json` (scripts `test:technical-page-inventory`, `test:homepage-design` only). Applies D2, D3. Proof: criterion 1 head commands. Needs nothing first.
- U2. Owns `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`. Applies D4. Proof: criterion 2 head commands. Needs nothing first.

Both proofs run on one host under separate throttled scopes. Planning ran three throttled scopes at once without interference beyond the quota, so they do not count as a shared test resource.

## Docs

No agent or human doc is affected (no doc describes test timeouts or `chainTest`).

## Open limitation

The floors are sized for a 15% single-scope throttle on this host. A load harsher than that can still exceed them. That is the intended trade under the operator's rule (no global raise, no retry).
