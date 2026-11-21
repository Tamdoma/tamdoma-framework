# Slot B initial review

- Base `994130bdda452b68699672ea383d357741c5acba`
- Reviewed head `0ae08c46c27eed88d1ecad18374b8e28e2900339`
- Verdict `fix`

## Fixes

**F1. A same-port replacement resolves against the old Astro server.** The shipped `gate-script-execution.ts` accepts `--port` and passes it to `startLocalEmDash` before running the verifier against the returned origin (`:52–56`, `:118–125`). An operator can target the port of an already running dev server for the project. At `kit/emdash/local-dev.ts:134–148`, the first TCP probe runs as soon as Bun spawns, before Astro's child can process `--force`. The local probe started a real Astro 7.3.3 EmDash fixture, then started the same project on the same port. The call resolved in 1 ms with the original Astro PID 2883408 still in the lock. The replacement PID 2895806 appeared 4,408 ms after the call began. The gate can verify the old instance or lose its connection when Astro stops that instance. This breaks criterion 3's replacement guarantee and D4's readiness guarantee. The existing replacement test allocates a different port for its second start. Require readiness of the launched server on the requested origin and add a red-first same-port proof. The probe stopped the replacement with the returned `stop()` and disposed the fixture. Neither PID remained.

Evidence: `check review-b-same-port-replacement: 1 implementation/check-review-b-same-port-replacement-1795116748203-2881405.log`.

**F2. Criterion 1 lacks its required base run through the suite command.** The brief calls for red at base and green at head through `bun run test:emdash-kit`. The report points to `check-c1c2-red-base-final-1795115884068-2345325.log`, which shows the expected Astro 30 s error and launcher exit diagnostic, with only 2 tests in 1 file. The plan lists a single-file invocation as a narrow working rerun. The head log shows `bun run test:emdash-kit` running 143 tests in 17 files. Record the full base run with the added test present, or document a valid proof-command correction under the plan’s equivalence rule. The specific failure is reproduced today, but the named base proof is missing.

## Verification

- `implementation/check-test-emdash-kit-1795116487533-2611581.log` reports 143 pass, 0 fail. Both new cases and the existing readiness, exit, replacement, fixture disposal and copy tests ran. `implementation/check-skills-typecheck-1795116495207-2636042.log` is green. The refresh has identical patches by range-diff and changes no launcher, fixture, test runner, manifest or lockfile input. The handoff commit preserves tree `6c629dc9d675b551b893d217132bc4fd4682bf7f` and the green `cheap` receipt `f57688d6-9167-46c7-8ccb-ebdeb1475335` applies to that tree.
- Criterion 2's short deadline passed. The V1–V3 logs show leaving an Astro descendant, omitting the kill and retaining the local config each fail the test. Three measured cold starts under `CPUQuota=15%` were 108,593, 68,290 and 61,893 ms in `implementation/check-measure-cold-start-cpuquota15-1795116297887-2516979.log`. Doubling the slowest and rounding up to 30 s gives the implemented 240,000 ms default. The no-argument path uses that constant.
- No documented behavior changed. The kit README, quick reference and runtime guide still describe the launcher running `astro dev` with the local Wrangler config. No `AREA.md` or lesson lines changed. The kit and test-site copy match byte for byte.
- No covered activity or count bounds apply (`grants: []`). Every check start for the leaf has a matching end in `issues/timings.jsonl`.

## Test-Change trailers

- `0ae08c46c`: `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts byte-identical re-sync of kit/emdash/local-dev.ts required by brief criterion 3 (kit copy is byte-identical); no expectation changed`. The path matches the `test` segment rule in Akrogon's `src/test-files.ts`. Criterion 3 explicitly requires the copy, and `cmp` confirmed it. The new deadline test has no prior expectations to cite.

## 2026-11-19 check.repair

Repaired F1 on `835a02944fa0ac64cc8cd45b23c893006676dc95`. Commit `2f9b182e2` adds the red-first regression. Commit `835a02944` checks that Astro's lock names the requested port and a PID in the spawned group using POSIX `ps`. The TCP probe still confirms that the requested port accepts connections. If the readiness check fails with an error, the launcher kills the group and removes the local Wrangler config. The kit and test-site copy match byte for byte. This also closes the listen-before-lock window noted in A's N1.

The same command, `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev-replace.test.ts`, failed before the fix because both starts reported the same Astro PID and passed after the fix.

- `check same-port-replacement-red: 1 implementation/check-same-port-replacement-red-1795116990945-2963896.log`
- `check same-port-replacement-green: 0 implementation/check-same-port-replacement-green-1795117098322-2992119.log`
- `check repair-test-emdash-kit: 0 implementation/check-repair-test-emdash-kit-1795117338600-2994536.log` — `bun run test:emdash-kit` on `835a02944`, 144 pass, 0 fail across 18 files. This reran all three planned criteria with the repaired inputs, including the slow start and its shutdown, the short-deadline cleanup, the existing different-port replacement, and the same-port regression.
- `check repair-skills-typecheck: 0 implementation/check-repair-skills-typecheck-1795117111795-2994127.log` — `bun run skills:typecheck` passed with the final implementation.

### Handed to A

- F2 — Criterion 1 is missing the base capture from the existing `bun run test:emdash-kit` runner. Run it on base with the planned `local-dev-deadline.test.ts` present and record the cap failure and launcher exit diagnostic in `implementation/report.md`, or record a proof-command correction with the equivalence evidence required by `plan-issue`.

## 2026-11-19 re-check

- Base `f491e9678f308cae631c51e3f430026684ea8f06`
- Reviewed head `568006d418ff6b09617da072f72430c2254bda7c`
- Verdict `ready`

`git range-diff 994130bdd..0ae08c46c f491e9678..568006d41` shows the same-port regression and repair (`ffea76839`, `dcacbffb3`) plus A's lint correction (`568006d41`). Comparing from B's repair head `835a02944` shows only the lint correction. The base refresh changed one satellite-network document outside the launcher and its proof inputs.

- F1 closed. The redo keeps the lock's port and process-group checks plus the TCP probe. The old regression log shows the stale PID at resolution. The current suite passes the same-port and different-port replacement cases. A moved child cleanup out of B's `finally`, retaining the group kill, exit wait and config removal on startup rejection. `check recheck-finally-lint: 0 implementation/check-recheck-finally-lint-1795118044970-3452710.log` confirms the exact Biome rule rejects `dcacbffb3` and accepts `568006d41`. The earlier stdin-based probe rejected its invocation on both versions and is excluded from the proof.
- F2 closed. The base proof tree `af89a7437` differs from `f491e9678` only by the frozen deadline test. `check c1-base-suite: 1 implementation/check-c1-base-suite-1795117589580-3157296.log` runs the full `bun run test:emdash-kit` command and shows Astro's 30-second cap, launcher exit 1, and the two expected deadline-case failures (141 pass, 2 fail). `check fix-test-emdash-kit: 0 implementation/check-fix-test-emdash-kit-1795117907776-3350569.log` runs the same command on the handed-off head and passes all 144 tests, including slow start and stop, deadline cleanup and launcher copy parity. The planned proof command needed no correction.

The configured `cheap` check passed for this head and tree `cf8e610f2d3d0bc1cb23cfbb2e866784db28212f`, receipt `fc447ff2-81c2-421c-bdde-d848469f2663` and log `implementation/check-cheap-1795117934961-3403822.log`. The kit and fixture copy match by `cmp`. The docs still describe `astro dev` running with the local Wrangler config. No covered activity applies, and all logged check starts have matching ends.

The `Test-Change` trailer in `ffea76839` cites F1's shipped `gate-script-execution.ts --port` caller and the regression's replacement-PID assertion. The trailers in `cc96d4a64`, `dcacbffb3` and `568006d41` all name `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` and cite criterion 3's byte-identical copy requirement. The test-path rule matches each path.

## 2026-11-19 merge verification failure

- Attempt `a14c5df6-40b6-4869-bf71-fde22e5ed727`, rebase target `c488ed3bf374d9cd3c2853368ef4f5bd2a27b835`, tested head `bb6bfacc70eff51a198d990c8a92b8f953ed0aef`.
- `akrogon verify --attempt a14c5df6-40b6-4869-bf71-fde22e5ed727` ran `bun run framework:verify` and exited 1. Receipt run `0637f9ee-74e2-4b40-93cc-0511efde37af`, log `implementation/check-verify-1795122415761-1170050.log`. The six reviewed patches match across the applied rebase by range-diff. `bun run test:emdash-kit` passed all 144 cases on the merge top.

**Merge F1. Playwright's Node startup path hits a Bun-only API introduced by this leaf.** `bun run test:e2e:emdash-kit` runs `[chromium] › emdash-kit e2e › routing and SEO head`. Its `beforeAll` calls `startLocalEmDash` (`e2e.spec.ts:200`) under Node with the existing `globalThis.Bun` shim (`:16–34`). The added readiness loop calls `Bun.sleep` (`kit/emdash/local-dev.ts:181`), which the shim does not supply. The log reports `TypeError: Bun.sleep is not a function`, 1 failed and 15 did not run. The same shim's `spawnSync` result exposes only `success` and `exitCode`, while the new process-group check reads `stdout` and `stderr`. Preserve the existing Playwright entry point and prove the full passing browser suite after repair. The narrow reproducing command is `bun run test:e2e:emdash-kit` from the worktree root, retaining the Playwright config, spec and output arguments defined by `package.json`. The verified failure has a direct source in the leaf, so it goes to `check.fix` without a full-suite retry on this head.

The same receipt also shows `bun run test:cf-pages-deploy` exit 1 in `the named install command installs the real 4.54.0 pin from another directory` at `deploy-core.test.ts:1810`, with `Received: null` and the 5,000 ms test timeout diagnostic. The leaf does not change that suite, its script or Wrangler inputs. No base comparison or known-red exemption was established for that separate failure. Leave Wrangler changes outside this leaf and account for that result on the next merge verification.

## 2026-11-19 re-check after merge failure

- Base `c488ed3bf374d9cd3c2853368ef4f5bd2a27b835`
- Reviewed head `39add49415756bdc2a3f8a9360b3e1da59349e6a`
- Verdict `ready`

`git range-diff f491e9678..568006d41 c488ed3bf..39add4941` shows six identical reviewed patches and one new launcher commit. The repair diff from rejected merge head `bb6bfacc7` replaces the readiness loop's Bun-only sleep and process-group query with `node:timers/promises` and `node:child_process`. The process-group, requested-port, and TCP readiness conditions are preserved. The Playwright shim, tests and scripts are unchanged. The `Test-Change` trailer on `39add4941` cites criterion 3 for the test-site launcher copy, a `test` path under the path rule. `cmp` confirmed identical bytes. No documented behavior changed.

- Merge F1 closed. The report records the rejected attempt, its command and runtime error, base and head, plus the red and green reproductions. `bun run test:e2e:emdash-kit` failed at `bb6bfacc7` with `Bun.sleep is not a function` and passed all 16 cases on `39add4941`. Both logs show the same spec and config flags with temporary output directories. Read back `implementation/check-e2e-kit-red-head-1795122541106-1604638.log` and `implementation/check-e2e-kit-green-1795122669702-1630655.log`.
- `implementation/check-e2e-conversion-1795122760685-1770888.log` shows all 3 Playwright conversion cases passed. The planned `bun run test:emdash-kit` passed all 144 cases on `39add4941`, including slow start, deadline cleanup and same-port replacement (`implementation/check-fix2-test-emdash-kit-1795123011045-1836643.log`). Green configured `cheap` receipt `9748af5e-1f37-4530-b034-dde5fce860d1` matches head and tree (`implementation/check-cheap-1795123037543-1925509.log`). All 53 leaf check starts have matching ends, and no covered operations apply.

The separate Wrangler install timeout from the rejected full merge run remains for the next merge verification. This review accepts the product repair and its current proofs.

## 2026-11-19 merge attempt `6f4ac186-69a8-4b62-bd21-a03ea739eea4`

- Rebase target `9197799f26ee8400c912f90b6033560dfb332cf7`, tested head `d12017a6a2338823ab464252dc2db6df9c8d68fe`. `git range-diff c488ed3bf..39add4941 9197799f2..d12017a6a` shows seven identical reviewed patches.
- Initial `akrogon verify --attempt 6f4ac186-69a8-4b62-bd21-a03ea739eea4` ran `bun run framework:verify` and exited 1. Receipt `745b0a80-008c-480a-9b35-7e1005523b7f`, log `implementation/check-verify-1795126143816-3060818.log`.
- The sole red script was `bun run test:consent-ad-signals`, which invokes `bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts`. `consent-ad-signals > accept-scope-pass: pass` expected 0 and received 1 from `SCRIPT_EXECUTION_CONSENT_EVAL_FAIL` with `BrowserCoreError` code `browser_already_running`. The fixture test starts `verify-script-execution.js` against static fixture output in an isolated Blepsis runtime. This path does not invoke the EmDash launcher or the changed tests. The leaf diff contains no plausible cause. One full retry on the unchanged head is required.
- The initial merge check passed 144 Bun-run EmDash tests and 16 EmDash browser tests. The previously failing Wrangler install case passed. The longest stages were rest-b (675 s), rest-a (431 s) and audit-satellite-network (370 s). The EmDash kit suite took 280 s on this merge run. The prior full merge run completed the same 144 kit cases in 307 s, and the previous leaf proof took 239 s with the kit suite alone.
- Retry `akrogon verify --attempt 6f4ac186-69a8-4b62-bd21-a03ea739eea4` ran `bun run framework:verify` on the unchanged head and exited 0. Receipt `13cbb83a-2107-4f09-960d-26d75373ef43`, log `implementation/check-verify-1795126889676-3416766.log`. The consent failure is inconsistent. Its case passed in 3.73 s and `akrogon flaky` logged the flip at `2026-11-19T22:21:30.379Z`. The same run passed all 144 kit tests, all 16 browser tests, and the pinned Wrangler installation. The longest stages were rest-b (674 s), rest-a (451 s), and rest-c (411 s). The kit test run took 296 s.
