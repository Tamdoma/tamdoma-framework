# Implementation report: verify-lane-limit

Serial-solo run: `implement: subagents` but every wave in plan.md holds one unit, so A implemented the leaf itself with no sub-briefs and no worker worktrees.

## Commits

- `8e9a11e290` test: lane-limit and signal cases for verify stage runner — tests committed before product code with per-file `Test-Change:` trailers.
- `1c379a51b7` feat: bound parallel verify lanes by TAMDOMA_VERIFY_JOBS — product change.

Base: `d96cde15e4dd56df4be5aad6db93b954631658f8`. Committed head: `1c379a51b780f24c77210592db5bcbb9cf2c8f63`. Refresh: fetched `origin/main`, leaf already up to date, no rebase move.

## Changed files and reasons

- `.claude/hooks/scripts/run-verify-stages.ts` — added `TAMDOMA_VERIFY_JOBS` parsing (positive integer, unset = unlimited, invalid throws `TypeError` naming the variable and value before any spawn). With the limit set, a `bun run <script>` stage whose script body is `bun run --parallel|--sequential [--no-exit-on-error] <lanes>` expands to per-lane `bun run <lane>` children capped at the limit (sequential mode runs lanes in order one at a time). Lane output is rewritten `<lane> | <line>`; lane results print `verify-lane <lane> <token>`; stage `verify-stage`/`not_run` lines and the signal re-raise keep their form. Signal handlers no longer kill children: signals reach every child through the shared process group, so the runner only stops launching queued lanes (`!trappedSignal` gates). Non-runner stages keep the single-child `stdio:'inherit'` path.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — property-form rewrites of the `framework:verify` exact-string, `:core` runner flag and `:cheap` runner flag pins; new cases: capped concurrency preserving exit 7 and naming the failing lane, invalid `TAMDOMA_VERIFY_JOBS` (0/-1/abc) refusal with no lane started, unset all-start (peak 3), sequential-order under limit (peak 1, order file), SIGTERM/SIGINT under limit 1 (queued lane never starts, running lane dies, wrapper re-raises).
- `.claude/hooks/tests/verify-aliases.test.ts` — `stagedVerifyBody` exact-string replaced by `stagedRunnerInvocation` plus property assertions (one guard, staged runner, cheap before core, no `hooks:verify`); removed the `framework:verify:cheap` `toStartWith('bun run --parallel …')` pin in the `hooks:selftest` test.

## Criterion proofs

1. `check impl-guard-tests: 0` `implementation/check-impl-guard-tests-1794997944201-1550163.log` — `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts`, 47/47 on the implementation head. Criterion-1 behavior proven by the new tests: peak ≤ 2 with all lanes finished and exit 7 named/preserved; unset starts all 3; `0`/`-1`/`abc` refused naming variable and value with no lane started. Deliberate-break red recorded at `check plan-tests-red3: 1` `implementation/check-plan-tests-red3-1794997880692-1535236.log` (limit ignored → peak 4 > 2).
2. Same log — `process-group SIGTERM/SIGINT under the lane limit stops running lanes and starts no queued lane` pass: wrapper terminates by the signal, queued lane never started, running lane never finished.
3. `check c3-head: 0` `implementation/check-c3-head-1794997955442-1551140.log` — both suites on leaf HEAD; `check c3-sequential: 0` `implementation/check-c3-sequential-1794997972830-1553343.log` — both suites on a `git worktree` copy of HEAD with `framework:verify:core` changed to `bun run --sequential --no-exit-on-error <same lanes>`; scratch removed after. Coverage checks stayed green; `scratch-root-inventory`'s expansion widening produced no new findings.
4. `check impl-typecheck: 0` `implementation/check-impl-typecheck-1794997934283-1549202.log` — `bun run hooks:typecheck`.
5. `check final-verify: 0` `implementation/check-final-verify-1794998013311-1582304.log` — both suites re-run after the commit repair (amend/reset of the two commits; contents identical to proven state).
6. `akrogon verify` — `verify leaf 1c379a51b780f24c77210592db5bcbb9cf2c8f63: green`. Ran the configured `checks` (cheap stage with `bun install`, `akrogon guard own-modules`, `framework:verify:cheap`) on a fresh checkout of the committed head. Wall time: minutes (the run's own output shows the cheap lanes completing through the new lane-prefixed runner output).

## Known limitations / unverified

- `TAMDOMA_VERIFY_JOBS` bounds lanes, not workers inside a lane (`hooks:selftest --parallel=8` unchanged) — design-stated exclusion.
- `bun run framework:verify:core` invoked directly stays uncapped; the limit lives in the stage runner (design-locked).
- Lane output interleaving is line-level under a buffered prefix, same granularity as `bun run --parallel`.
- No credentials needed: `env_names: []`, no `Missing:` lines. No grant-covered or paid operations; no count lines.

## Doc updates

None — plan.md's docs checklist found no doc referencing the runner flag or stage script form; the diff stales none.
