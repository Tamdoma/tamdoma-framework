# Report: emdash-start-deadline

Serial-solo (one unit), implemented by A with no workers.

## Bases and heads

- Plan base `5dc02de2a`. Pre-rebase head `10fcc36a4` (test `8c7830859`, product `10fcc36a4`).
- Refresh: base `5dc02de2a` → `994130bdd`, head `10fcc36a4` → `063756217` (test `9c8ab3a25`, product `063756217`). `git diff --stat 5dc02de2a 994130bdd` over `.claude/skills/dev-build-astro`, `_shared/libraries/fixture-install`, `package.json`, `bun.lock` is empty, so proofs from `10fcc36a4` stand for `063756217`.

## Changed files

- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`: `startLocalEmDash` spawns `bunx astro dev --force --host 127.0.0.1 --port <port>` with `ASTRO_DEV_BACKGROUND=1`, detached (own group), output to `.astro/dev.log` (fd closed in `finally`), unref'd. It polls a TCP connect to `127.0.0.1:<port>` every 200 ms. On child exit or `deadlineMs` it SIGKILLs the group (ignoring only `ESRCH`), awaits exit, removes the wrangler config and throws naming the command, path, origin, `exited <code>` or `reached its <ms> ms deadline`, and the log path. New optional `deadlineMs`, default `LOCAL_EMDASH_START_DEADLINE_MS = 240_000`. Docstring rewritten. `stop()` unchanged (D1–D9).
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts`: byte-identical copy.
- Test (planning commit): `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts`.
- Docs: none changed (plan: README/quickref/runtime guide still true).

## D7 default measurement

- Command: `systemd-run --user --scope -q -p CPUQuota=15% bun <scratch measure-start.ts>`. The script runs three cold starts of a fresh emdash-kit fixture (normal config) through the new launcher with `deadlineMs: 1_800_000`, timing until resolve, then stops. Run on `10fcc36a4`'s product code before the constant was set.
- Result: `check measure-cold-start-cpuquota15: 0 check-measure-cold-start-cpuquota15-1795116297887-2516979.log`. Durations were 108 593, 68 290 and 61 893 ms. Wall 309 s.
- Value: 2 × 108 593 = 217 186 ms, rounded up to a whole 30 s = 240 000 ms. The script was a scratch file and is deleted.

## Proofs (commit `10fcc36a4`, green inputs unchanged at `063756217`)

| Criterion | Test | Command | Result |
|---|---|---|---|
| 1 | `local-dev-deadline.test.ts` › "resolves a start slower than 30 s and stop leaves no server" | `bun run test:emdash-kit` | pass 54.2 s |
| 2 | `local-dev-deadline.test.ts` › "rejects at its deadline and leaves no child on the port" | `bun run test:emdash-kit` | pass 47.7 s |
| 3 | `local-dev.test.ts` "dies before listen", "already has a server", "kit copy is byte-identical", plus `fixture-dispose.test.ts` | `bun run test:emdash-kit` | pass |

- `check test-emdash-kit: 0 check-test-emdash-kit-1795116487533-2611581.log`: 143 pass, 0 fail, wall 179 s.
- `check resolves-after-listen: 0 check-resolves-after-listen-1795116539756-2636276.log` (127.0.0.1 and localhost case, 44.4 s).
- `check skills-typecheck: 0 check-skills-typecheck-1795116495207-2636042.log`.
- Red at base and condition violations (V1–V6): see `plan.md`.
- Default use (criterion 2): a caller with no `deadlineMs` gets the constant through the destructuring default. Criterion 1's test passes none and resolves after 31 s. No test waits out 240 s.
- `akrogon verify` on `063756217`: `verify leaf 0637562173a6c4894dfeb7f8783b02d7a197ddc3: green`, wall 47 s.

## Handoff head

- Trailer-only empty commit on top of `063756217` adds `Test-Change:` for the test-site copy (`phase` refused without it). Same tree, so `akrogon verify` reused receipt `f57688d6-9167-46c7-8ccb-ebdeb1475335` (tree `6c629dc9`). Moved to `check.review`.

## Limitations

- `astro dev logs` is not promised (design exclusion).
- The default's ×2 and rounding margin is A's choice over the operator's sizing rule.
- The 240 s default is below the 300 s per-test timeouts in the emdash-kit tests. A hung start in those tests fails with the launcher's deadline message, not a bun timeout.
- No retries, no tests written or changed during implement.

## check.fix (2026-11-19)

- Prior reviewed base `994130bdd`, head `0ae08c46c`. B's repair head `835a02944` (F1: `2f9b182e2` test, `835a02944` fix).
- Refresh: base `994130bdd` → `f491e9678`, head `835a02944` → `dcacbffb3`. `git diff --stat 994130bdd f491e9678` over `.claude/skills/dev-build-astro`, `_shared/libraries/fixture-install`, `package.json`, `bun.lock` is empty. Handed-off base `f491e9678`, head `568006d41`.
- Handed to A, F2 (criterion 1 base run through `bun run test:emdash-kit`): ran in a temporary detached worktree at `af89a7437` (new base `f491e9678` + planned test commit), after setup. `check c1-base-suite: 1 check-c1-base-suite-1795117589580-3157296.log`: 143 tests in 17 files, 141 pass, 2 fail, wall 189 s. The only failures are the two new cases. Criterion 1 shows Astro's `Dev server failed to start within 30s.` and `bunx astro dev --background --force ... exited 1 in <fixture> before http://127.0.0.1:<port> listened; see <fixture>/.astro/dev.log`. Criterion 2 shows `Received: "... exited 1 ..."` with no `deadline`. Temporary worktree removed. No proof-command correction.
- `akrogon verify` on `dcacbffb3` was red: `lint` (biome `noUnsafeFinally`, `local-dev.ts:184`, the `throw` inside B's repair's `finally`, in both copies). The cause is in the leaf diff, so no retry. Repair `568006d41` moves the kill, wait and config removal into a `stopChild` called from a `catch` and on the exit or deadline path. Same behavior, copy re-synced, `Test-Change` trailer for the copy.
- Proofs on `568006d41`: `check fix-test-emdash-kit: 0 check-fix-test-emdash-kit-1795117907776-3350569.log`, 144 pass, 0 fail across 18 files (criteria 1–3 plus B's same-port case), wall 220 s. `akrogon verify`: `verify leaf 568006d418ff6b09617da072f72430c2254bda7c: green`, wall 24 s.

## check.fix 2 (2026-11-19, red merge ending)

- Rejected run: attempt `a14c5df6-40b6-4869-bf71-fde22e5ed727`, rebase target (base) `c488ed3bf`, tested head `bb6bfacc7`. The recorded command `akrogon verify --attempt a14c5df6-…` (`bun run framework:verify`) exited 1. Failing output in `review-B.md` Merge F1: `TypeError: Bun.sleep is not a function` at `local-dev.ts:181` under `bun run test:e2e:emdash-kit`, 1 failed and 15 did not run.
- Refresh: the leaf branch was already at `bb6bfacc7` on `c488ed3bf` (the merge seat's applied rebase), so no move. Prior reviewed base `f491e9678`, head `568006d41`. Handed-off base `c488ed3bf`, head `39add4941`.
- Reproducing command: `bun run test:e2e:emdash-kit`. Red on the rejected head `bb6bfacc7`: `check e2e-kit-red-head: 1 check-e2e-kit-red-head-1795122541106-1604638.log` (same `Bun.sleep` error, 1 failed, 15 did not run, wall 3 s).
- Cause: Playwright runs specs under Node with the spec's `globalThis.Bun` shim (`e2e.spec.ts:16–34`: `write`, `spawn`, `spawnSync` returning only `success`/`exitCode`). The readiness loop's `Bun.sleep` and the lock-owner check's `Bun.spawnSync(...).stdout/stderr` are outside the shim.
- Repair `39add4941`: `sleep` from `node:timers/promises` and `spawnSync` from `node:child_process` (`encoding: "utf8"`, `status`) in `local-dev.ts`. Both work under Bun and Node. Copy re-synced, `Test-Change` trailer. No test changed.
- Rerun on `39add4941`, base `c488ed3bf`:
  - `bun run test:e2e:emdash-kit`: `check e2e-kit-green: 0 check-e2e-kit-green-1795122669702-1630655.log`, 16 passed, wall 109 s.
  - Same-shim consumer `bun run test:e2e:emdash-conversion`: `check e2e-conversion: 0 check-e2e-conversion-1795122760685-1770888.log`, 3 passed, wall 84 s.
  - Criteria 1–3, `bun run test:emdash-kit`: `check fix2-test-emdash-kit: 0 check-fix2-test-emdash-kit-1795123011045-1836643.log`, 144 pass, 0 fail, wall 240 s.
  - `bun run skills:typecheck`: `check fix2-skills-typecheck: 0 …-1795122558286-1616054.log`. Biome error-level lint is clean on the launcher.
  - `akrogon verify`: `verify leaf 39add49415756bdc2a3f8a9360b3e1da59349e6a: green`, wall 24 s.
- Not repaired here: the separate `test:cf-pages-deploy` red in the same receipt (`deploy-core.test.ts:1810`, 5 000 ms timeout). Its suite, script and Wrangler inputs are untouched by this leaf, and it was not handed to A. It is left for the next merge verification, as `review-B.md` states.
