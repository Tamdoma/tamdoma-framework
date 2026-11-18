# Plan: verify-lane-limit

Slot A synthesis from brief.md and design.md at leaf `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-load/verify-lane-limit`. AKROGON_BASE=d96cde15e4dd56df4be5aad6db93b954631658f8.

## Read-first

- `/.claude/hooks/scripts/run-verify-stages.ts` — the product change (stages loop, `currentChild` signal model).
- `/.claude/hooks/scripts/run-with-root-state-guard.ts` and `/.claude/hooks/scripts/checkout-guard-shared.ts` — outer process; guard children run via `spawnSync(..., {stdio:'inherit'})` with no signal forwarding: signals reach the stage runner through the shared process group, as the existing `killStagedRun` tests prove by signalling `-pid` (detached group). Confirms design's "signals reach the stage runner as today".
- `/.claude/hooks/tests/run-with-root-state-guard.test.ts` — holds the literal pins to rewrite (~line 58 exact-string `framework:verify`, `framework core runs the parallel lanes without chained wrappers`, `framework cheap is the lone stage before core and runs its members in parallel`), the `parallel --no-exit-on-error waits for slow child and preserves failing exit code` test whose style the criterion-1 test follows, `killStagedRun`/`stagedSignalFixture` helpers for the criterion-2 test, and the `destructive child` fixture whose `package.json` stages stay whole-command (`bun destructive.ts && exit 3`, `bun destructive.ts`) — unaffected by D2 classification.
- `/.claude/hooks/tests/verify-aliases.test.ts` — `stagedVerifyBody` const (line 15) + `framework:verify stays wrapped by the root-state guard over the staged runner` (~line 726, rewritten to property form); `hooks:selftest is a direct framework:verify:core member reached exactly once` cheap-runner pin at ~line 395 (removed); `directTokens` (line 80) and `reachableScriptNames` (contracts-verify.ts:864) already filter `--` flags and read lane names from `package.json`, surviving either runner flag; the coverage checks `framework:verify closure preserves fast steps...` (~line 409) and `a tracked test file new since the base...` (~line 506) stay untouched.
- `/.claude/hooks/tests/scratch-root-inventory.test.ts` — `expandScripts` (line 45) regex `(?: --sequential| --no-exit-on-error)*` does not match `--parallel`, so today's parallel core falls into the leaf bucket unexpanded; under `--sequential` it expands. Risk under criterion 3: expanded leaf entry files could surface checkout-anchored scratch roots — see T-C3. Not a pin to change; keep the file untouched.
- `/.claude/hooks/tests/playback-lane.test.ts`, `/.claude/hooks/tests/skills-typecheck-switch.test.ts` — use membership tokens and `hasMember`, runner-flag agnostic; untouched.
- `/.claude/workflow/scripts/contracts-verify.ts` — `reachableScriptNames`; untouched.
- `/package.json` lines 181–186 — the stage/lane scripts; unchanged by this leaf (D5).
- `learnings/LESSONS.md` — relevant lessons: `2026-09-13-leaf-artifacts-authoritative-checkout` (this file lives in the registered checkout's issues tree, not the worktree); `2026-09-13-bun-test-path-needs-dot-slash` (all `bun test` invocations use `./` prefix); `2026-10-08-bun-test-isolate-zombie-stall` (if a run stalls on a zombie `bun` child, check `ps` and SIGTERM the test pid before blaming the leaf).

## Decisions

- **D1 — Limit parsed once, validated before anything starts.** At startup, `TAMDOMA_VERIFY_JOBS` unset/empty → `limit = null`. Otherwise `/^\d+$/` must match and the value must be ≥ 1; `0`, `-1`, `abc`, `2.5` all throw `TypeError('TAMDOMA_VERIFY_JOBS must be a positive integer, got "0"')` naming the variable and the value, before any stage spawn. Matches the file's existing `TypeError` usage-error convention (exit 1 via bun's uncaught-throw).
- **D2 — Unset keeps the whole-script spawn.** With `limit = null` the runner spawns one child per stage exactly as today (`stdio: 'inherit'`, one `currentChild`). Minimal blast radius; "all lanes start without waiting" for free through `bun run --parallel` itself. (Resolves design open question 1.)
- **D3 — Set expands runner-form stages into lanes; other stage argv run as one child.** With `limit` set, a stage whose argv is `bun run <stage>` and whose `package.json` script body matches `^bun run\s+--(?<mode>parallel|sequential)(?<flags>(?:\s+--no-exit-on-error)*)\s+(?<lanes>.+)$` spawns `bun run <lane>` per lane token, capped at `limit` running. A `--sequential` stage runs lanes in token order one at a time. A `--parallel` stage spawns at most `limit` children concurrently. `--no-exit-on-error` present → every lane runs, stage result is the first failing lane's exit code in lane-list order (a killed or spawn-failed lane yields its own token per existing `stageResultToken`); absent → stop launching after the first failure. Any other stage argv shape (e.g. `bun destructive.ts`, `bun run` naming a non-runner script) keeps the single-child path. `package.json` is read from `process.cwd()/package.json` once at startup when limit is set (guard always runs the chain from the repo root; tests invoke the runner from the fixture root).
- **D4 — Signals: group delivery, runner never kills.** `runGuardedChild` uses `spawnSync` + `stdio:'inherit'`; the test suite's detached-group kills prove the group receives the signal directly. The runner keeps its existing `onTerm`/`onInt` handlers but tracks a `Set` of running lane children instead of one `currentChild`, and does not call `.kill` on them — they were signalled by the group. Queued lanes never start: the lane loop checks `trappedSignal` before each spawn. After the interrupted stage's lanes settle it prints the stage line (`signal=<sig>`), `not_run` lines for lanes that never started, `reportSkipped` for later stages, re-raises, exits 1 — the existing signal-result shape, extended to the lane layer. (Resolves design open question 2: yes, guard unchanged.)
- **D5 — `package.json` untouched.** No script changes; the limit lives entirely in `run-verify-stages.ts` plus the env var. `framework:verify` keeps its exact body, so criterion 3's wrapper property stays.
- **D6 — Lane output keeps the lane name.** Lane children spawn with `stdio: ['ignore','pipe','pipe']`; each line is written through as `<lane> | <line>` (mirroring `bun run --parallel`'s own prefix, verified on host: `a | AAAA`). Lane results print as `verify-lane <lane> <exit_code=N|signal=S|not_run>` after the stage's lanes settle; the stage `verify-stage <name> wall_time=… exit_code=N` line is unchanged. No reader of this output was found at charting and none found in the tree.
- **D7 — Pin rewrites (lock 4a).** In `run-with-root-state-guard.test.ts`: the exact-string `framework:verify` check becomes a property test (one `guardCommand` occurrence, the runner script invocation, `framework:verify:cheap` before `framework:verify:core` in argv order, no direct `hooks:verify`); `framework core runs the parallel lanes without chained wrappers` becomes `framework core is one bun run stage script without chained wrappers` asserting a `bun run (--parallel|--sequential)` runner prefix and keeping every negative pin; `framework cheap is the lone stage before core…` keeps its name, drops the `--parallel` literal in favor of the same runner-form prefix. In `verify-aliases.test.ts`: `stagedVerifyBody` becomes `stagedVerifyParts` (guard command, runner path, cheap then core) and the wrapper test asserts parts and stage order; the `toStartWith('bun run --parallel --no-exit-on-error ')` cheap pin in the `hooks:selftest` test is removed (membership assertions stay); the rest-lane `--sequential` pin stays (rest lanes are not the criterion-3 subject).
- **D8 — New tests live in `run-with-root-state-guard.test.ts`.** Four tests (see checklist): limited-run behavior, invalid values, unset-starts-all, signal-under-limit ×2 (SIGTERM and SIGINT). Lane concurrency is proven by per-lane `[start, end]` ms timestamps written to files and a computed max-overlap peak — no shared counter to race. Sequential-form proof is a fixture `bun run --sequential` stage under `TAMDOMA_VERIFY_JOBS=2` asserting order and peak ≤ 1.
- **D9 — Criterion 3 scratch proof is a `git worktree` copy, not a rerun on leaf files.** A `git worktree add` of this leaf's HEAD under `/tmp`, `package.json` there edited `framework:verify:core` `bun run --parallel` → `bun run --sequential`, then `bun test --isolate` of both files inside the scratch. This tests the leaf's own suites against the sequential form, per the criterion.

## Interfaces

- `run-verify-stages.ts` gains: `parseLimit(env)`, `laneList(scripts, stageName, argv)` returning `{mode, noExitOnError, lanes}|null`, `runLanes(...)` returning `StageOutcome`, `running: Set<ChildProcess>` replacing `currentChild`. Signal handlers and `runStages` control flow stay.
- `process.env.TAMDOMA_VERIFY_JOBS` — new env setting, positive integer, unset = unlimited.
- `package.json` scripts — read source of lane lists; `bun run <lane>` is the lane spawn form.

## Checklist — waves

### Wave 1 (2 units, disjoint paths)

**U1 — test updates in `run-with-root-state-guard.test.ts`** (owns that file only)
- Rewrite the three pins per D7 (property-form wrapper, runner-form core/cheap).
- Add `limited run keeps at most TAMDOMA_VERIFY_JOBS lanes running and preserves the failing lane's exit code` — fixture `package.json` with a `bun run --parallel --no-exit-on-error` stage of 4 lanes, 3 sleeping 1500 ms writing `s:<ms>,e:<ms>` timeline files, one exiting 7; run `bun run-verify-stages.ts -- bun run par` with `TAMDOMA_VERIFY_JOBS=2`; assert peak ≤ 2, all markers/timelines present, status 7, output names `fail-lane`.
- Add `TAMDOMA_VERIFY_JOBS rejects non-positive values before any lane starts` — table `0`, `-1`, `abc`; assert exit non-zero, stderr contains `TAMDOMA_VERIFY_JOBS` and the value, no lane marker file exists.
- Add `without TAMDOMA_VERIFY_JOBS every parallel lane starts without waiting` — 3 lanes, no env; assert peak ≥ 2.
- Add `TAMDOMA_VERIFY_JOBS runs a sequential stage's lanes one at a time in order` — sequential stage, limit 2, lanes append `name:s` to an order file; assert order `a,b`, peak ≤ 1.
- Add signal tests `SIGTERM under the lane limit stops running lanes and starts no queued lane` and `SIGINT …` — spawn the runner detached with `TAMDOMA_VERIFY_JOBS=1`, 2 lanes; poll for `a-start` marker, `process.kill(-pid, sig)`; assert `a-done` absent, `b-start` absent, wrapper terminated by the signal, output contains `signal=<sig>`. Reuse `killStagedRun`'s pattern.
- Criterion proofs: C1 (limit cap, all lanes run, exit 7 preserved and named, unset all-start, invalid values), C2 (both signals, no queued lane starts).

**U2 — `verify-aliases.test.ts` pin rewrite** (owns that file only)
- `stagedVerifyBody` → `stagedVerifyParts`; wrapper test asserts guard command, runner path, `framework:verify:cheap` before `framework:verify:core`, no `hooks:verify` token.
- Remove the cheap `toStartWith('bun run --parallel --no-exit-on-error ')` pin at ~line 395; keep the `hooks:selftest` membership and `framework:verify:fast` absence assertions.

### Wave 2 (1 unit)

**U3 — `run-verify-stages.ts` implementation** (owns that file only; prerequisite: U1 tests committed and red on the intended assertions)
- Implement D1–D6. Keep `TypeError` usage-error style, `stageResultToken`, `reportSkipped`, `verify-stage`/`not_run` output shapes.
- Criterion proofs: all of C1 and C2 green; deliberate-break evidence = the U1 red run recorded below (limit ignored → peak 4 > 2).

### Wave 3 (1 unit, verification only)

**U4 — criterion-3 scratch-copy run** (owns `/tmp` worktree only; prerequisite: U3)
- `git worktree add /tmp/verify-lane-limit-seq HEAD`; edit its `package.json` `framework:verify:core` to `bun run --sequential --no-exit-on-error <same lanes>`; run `bun test --isolate` on both test files inside it; `git worktree remove` after.
- Criterion proof: C3 (no red under `--sequential`; coverage checks already stay because no lane drops; `scratch-root-inventory.test.ts` expansion widening under `--sequential` is the named risk — if it turns red it is a pre-existing scratch-anchor defect the criterion's same-work run will already have flagged or not).

## Criterion proofs and red records

| Criterion | Proof command (all via `akrogon run-check`) | Test | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts` | the four new tests above; deliberate break shown by the base red run (limit ignored) | minutes | runner or `package.json` stage scripts change |
| 2 | same command | the two signal tests | seconds | runner signal path changes |
| 3 | `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/verify-aliases.test.ts` on the leaf HEAD and on the scratch `--sequential` copy | whole suites | minutes | any test file or runner-flag change |

Red records (each `check <label>: <exit> <path>` cited):
- `check plan-tests-red3: 1` `implementation/check-plan-tests-red3-1794997880692-1535236.log` — 6 intended reds at base: capped-lanes test (peak 4 > 2, limit ignored; this is the criterion-1 "deliberate break" red), 3 invalid-value tests (env ignored, lanes ran), 2 signal tests (queued lane `b-start.txt` exists). Pin rewrites pass in the same run.
- unset-start and sequential-order tests: green at base and stay green (existing behavior proofs).

Green proofs after implementation:
- C1+C2: `check impl-guard-tests: 0` `implementation/check-impl-guard-tests-1794997944201-1550163.log` — all 47 pass including the new limit, invalid-value, sequential-order, SIGTERM and SIGINT cases.
- C3 head: `check c3-head: 0` `implementation/check-c3-head-1794997955442-1551140.log` — both suites pass on leaf HEAD.
- C3 scratch `--sequential`: `check c3-sequential: 0` `implementation/check-c3-sequential-1794997972830-1553343.log` — both suites pass on a `git worktree` copy of HEAD with `framework:verify:core` changed to `bun run --sequential`; scratch removed after the run.
- `check impl-typecheck: 0` `implementation/check-impl-typecheck-1794997934283-1549202.log` — `bun run hooks:typecheck` green.
- `check plan-aliases-red: 1` `implementation/check-plan-aliases-red-1794997852790-1530042.log` — mid-edit run superseded by plan-tests-red3.

Condition checks beside each criterion:
- "never more than 2 lanes running": decided by the scheduler loop (`pending.length < cap`); the timeline-peak assertion catches any launch-over-cap; red shown at base where cap is ignored.
- "starts every lane": decided by the cursor loop; the marker-file assertions catch a dropped lane; not reachable-broken by D3 since the loop only exits early on signal or failure-without-no-exit-on-error, both named in the criterion.
- "exits 7 / names the lane": decided by `summarizeStageOutcomes` first-failure-in-lane-order and the `verify-lane`/`lane |` output; the test asserts status 7 and `fail-lane` in output; a wrong pick would surface as a different exit code or missing name.
- "invalid value stops before any lane": decided by `parseLaneLimit` at startup before `runStages`; the marker-absence assertions catch a late check.
- "no queued lane starts / running lanes stop": decided by the `!trappedSignal` launch gates; the `b-start.txt` absence catches a queued launch, `a-done.txt` absence catches a running lane surviving the group signal; runner never kills because the detached-group signal reaches children directly (proven by the pre-existing `killStagedRun` tests).
- "cheap before core / one guard / no direct hooks:verify": decided by `package.json`, unchanged; property assertions cover order and membership without pinning the runner flag.

Credentials: none — the design names no env variables; `akrogon status verify-lane-limit` shows `env_names: []`, no `Missing:` lines. No grant-covered operations; local test runs only, no count lines needed.

## Docs checklist

- `/.claude/hooks/README.md` — no change (no `run-verify-stages`/lane-limit surface documented there).
- `/.claude/docs/validation.md` — no change (no `run-verify-stages`/`--parallel` pinning found).
- `/.claude/docs/framework-overview.md` — no change (line 538 talks data sources, not runner flags).
- No other agent or human doc references the runner flag or stage script form.

## Open limitations

- A lane name on each output line is produced by piping (D6); interleaving across lanes is line-level, same as `bun run --parallel` today.
- `--sequential` expansion of `scratch-root-inventory.test.ts` under the criterion-3 scratch may surface pre-existing checkout-anchored scratch roots; that file is untouched by this leaf and any such red is a base defect to be judged under the known-red rule, not this plan's scope.
- The setting bounds lanes, not workers inside a lane (`hooks:selftest --parallel=8` stays) — design-stated exclusion.
