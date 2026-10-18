# Implementation report: phase-reconcile

Base: `b800b57920d74f10898f0f475bb6433efe9086f9` (origin/main, fetch at implement start — branch was already on it, refresh a no-op).
Head: `6819efb8e82abf2ae425edcd912f79d9205abc1d`.
Mode: delegated, two waves ([U1] → [U2, U3]); worker worktrees removed.

## Commits (base..head)

- `bb5e674fb` test(phase-reconcile): red-first criterion tests (A, plan.synthesis)
- `1db2d3bb7` test(phase-reconcile): correct a2 index expectation (A; plan-test fix — replays fixture has no `ax`, so `a2` is index 1; cited real output `reconcile-phase: realigned phase a2: current_phase_index 0 -> 1`)
- `efad79941` feat(phase-reconcile): checked reconcile of a stale phase tuple (U1, cherry-picked from `a0174cdc8`)
- `9bea6e8eb` feat(phase-reconcile): stale-tuple sensors name reconcile-phase (U2, cherry-picked from `17cbd4162`)
- `6819efb8e` docs(phase-reconcile): point resume guidance at reconcile-phase (U3, cherry-picked from `6bc843766`)

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `ReconcilePhaseResult` + `reconcileChecked` (name resolution in effective sequence, single `withProgression` write, live gate/tracker remap by name, manual-checkpoint arming, fresh entry on missing `phase_entered_at`, atomic refusals); `missingEntryTimeStop` and gate-mismatch messages now name `reconcile-phase.ts`.
- `.claude/hooks/infrastructure/hook-state.ts` — facade export of `reconcileChecked` + type.
- `.claude/workflow/scripts/reconcile-phase.ts` — new CLI, `enter-blueprint.ts` conventions (usage exit 2, refused exit 1, `already consistent` noop).
- `.claude/workflow/scripts/advance-phase.ts` — `decide()` refuses a stale tuple naming reconcile; plain close counts only records `opened_at > enteredAt`.
- `.claude/hooks/validation/validate-phase-sequence.ts` — silent `getCurrentPhaseIndex` remap removed (reconcile-on-read rejected by design); explicit stale-tuple block naming `reconcile-phase`.
- `.claude/hooks/posttool/posttool-core.ts` — `refused` outcome carries `staleTuple`; emit appends the pointer only then.
- `.claude/hooks/validation/validate-progression-tuple.ts` — message/comment name all three checked writers.
- `.claude/workflow/orchestrator/startup.md`, `invoke-contract.md` — resume gate names `reconcile-phase.ts`; checked-writers line updated.
- Tests (planned, A's commit + correction): `phase-advance-decisions.test.ts`, `phase-advance-replays.test.ts`, `validate-phase-sequence.test.ts`, `posttool-progression.test.ts`.

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` (u1 worker) | `a0174cdc8` | 69 pass 0 fail — `check u1-decisions: 0` `implementation/check-u1-decisions-1792263856881-3999150.log` |
| `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts` (u1 worker) | `a0174cdc8` | 7 pass 2 fail (fixture expectation bug, A corrected) — `check u1-replays: 1` `implementation/check-u1-replays-1792263865926-4002952.log` |
| neighbour suites (6 files) | `a0174cdc8` | 70 pass — `check u1-neighbours: 0` `implementation/check-u1-neighbours-1792263872962-4010079.log` |
| hooks typecheck + contracts (u1) | `a0174cdc8` | green — `check u1-typecheck/u1-contracts: 0` |
| `bun test` validate-phase-sequence + posttool-progression (u2) | `17cbd4162` | 27 pass — `check u2-seq/u2-progression: 0` |
| full `hooks:selftest` (u2) | `17cbd4162` | 3790 pass 0 fail — `check u2-selftest: 0` `implementation/check-u2-selftest-1792264046787-4164781.log` |
| contracts (u2) | `17cbd4162` | green — `check u2-contracts: 0` |
| `bun test` all 4 leaf test files (A, landed head) | `6819efb8e` | 105 pass 0 fail — `check wave2-landed: 0` `implementation/check-wave2-landed-1792264081470-24466.log` |
| `akrogon verify` (runs every `checks` command on fresh checkout) | `6819efb8e` | green — `verify cheap: 0` `implementation/check-cheap-1792264115161-29224.log`; `verify leaf 6819efb8e: green` |

Done-criterion proof rerun on head: all new criterion tests inside the 105-test run above; red-first runs recorded in plan.md (`check decisions/replays/seqguard` logs).

## Known limitations

- (U1) realign stdout names the phase only when the tuple changed; `phase` set with `current_phase_index: null` now refuses via the reconcile message rather than "not current"; unfinished-record refusal scans all live records by design; a gate bound to a different blueprint is left untouched.
- (U2) emit lines truncate at 260 chars (pointer lands well inside); `current_phase_index: null` with a saved `phase` counts as stale in the validator's block too; stale blocking applies on the resolved-target path only (direct-mode stays allowed).
- (U3) `invoke-contract.md` cites filenames + directory, runnable `bun ...` form is in `startup.md`; refusal/rename cases intentionally undocumented.
- A saved phase renamed in the blueprint refuses by design (plan D2/D10 open limitation).

## Unverified criteria

None. All 8 done-criteria have green proof on head; `checks` (cheap) green via `akrogon verify`.
