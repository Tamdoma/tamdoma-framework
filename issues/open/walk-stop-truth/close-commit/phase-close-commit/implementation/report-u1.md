# U1 worker report: close-sweep collector, commit funnel, checkpoint site

Commit: 1a964d0d4509b19d067c1e553bb0c545d81ee84d — feat(phase-close-commit): collect closing roots and commit them at phase close

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — extracted the sweep predicates into `closingSweep` (shared by the delete loop and the new collector); `deleteBlueprintPhaseRecords` now returns the swept records' declared roots (`baseline?.roots ?? resolveStepOutputs(handoff)`, `normalizeDeclared` over the union) and no longer calls `stageDeletedDispatchFiles`; added exported `collectClosingRoots`; `GateTransitionOutcome` gained `closingRoots` + `commitPhaseEnteredAt`; `resolveGateTransition` captures the delete/collect result in the callback and calls `commitPhaseClose` after the existing step-commit block inside the same `advanced` guard, own try/catch with `[hook-state] phase close commit warning`.
- `.claude/hooks/infrastructure/step-commit.ts` — new `commitPhaseClose(args: PhaseCloseArgs)` beside `commitStepOutputs`: enabled config → duplicate key → `normalizeDeclared(roots)` → `gitStatusPorcelain` scoped by `literal()` root pathspecs → normalize/blocklist/dedupe → `gitStageFiles` + `gitCommitOnly` → `tryMarkStepCommitted`. Never throws, writes no held_files.
- `.claude/hooks/infrastructure/hook-state.ts` — re-exports `collectClosingRoots` next to `deleteBlueprintPhaseRecords` (U2/U3 import surface).

## Tests run

- `bun run hooks:typecheck` — clean.
- `akrogon run-check --name u1-tests -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/phase-close-commit.test.ts ./.claude/hooks/tests/held-files.test.ts ./.claude/hooks/tests/step-commit-baseline.test.ts ./.claude/hooks/tests/hook-state-rewind.test.ts` — 26 pass / 10 fail across 3 files (check-u1-tests-1795467910662-1869827.log). NOTE: `hook-state-rewind.test.ts` does not exist in this worktree; bun silently skipped it. The real rewind suite is `manual-phase-close.test.ts` — run separately below.
- `akrogon run-check --name u1-rewind -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/step-commit.test.ts` — 40 pass / 0 fail. RW3 (`commit pending at rewind` staging) green: rewind holds unchanged.

Passing: P4 (returns `['out-p4']`, no holds, swept record deleted). Checkpoint-site phase-close commits observed in logs: `[phase-close] committed 0e13b06: phase-close(gate-phase): test-baseline-bp (2/4)` etc.

Expected-red (other units' surfaces):
- P1 (phase-close-commit.test.ts:257) `declared root clean after the close sweep` — `?? out-sys/real.txt ?? out-sys/side.txt`; dies before the gate half because the posttool site is U2.
- P2 (line 295) `declared root clean` — `?? out-p2/f.txt`; posttool site (U2). Outside path stayed uncommitted.
- P3 (line 321) `last slot root clean after the completed advance` — `?? out-last/late.txt`; posttool 'completed' site (U2).
- P5 (line 400) `output_dir clean after the manifest close sweep` — `?? out-par/late.md`; advance-phase site (U3).
- held-files C2 (line 395) `swept record's frozen hold listed` — expected `commit pending at phase close`, got undefined; removed mechanism (U4).
- held-files C2 (line 418) `committed evidence listed pending its phase commit` — undefined; same.
- step-commit-baseline C2 (line 302) `committed file enters as phase-close evidence` — undefined; same.
- step-commit-baseline C3a (line 331) `HEAD keeps step bytes` — `drifted after completion`; close now commits the drifted file instead of holding it (U4 assertion update).
- step-commit-baseline C3c (line 509) same `HEAD keeps step bytes` — `drifted after completion`.
- step-commit-baseline C2b (line 738) `unfrozen earlier record still lists evidence` — 0 entries; same.

## Known limitations

- `commitKey` for the checkpoint site includes the closing phase's `phase_entered_at` (`phase-close:<blueprint>:<phase>:<enteredAt>`), matching plan D4; non-advance outcomes carry `commitPhaseEnteredAt: null` and never reach the call.
- Plan D3 mentions an `isGitRepo()` gate — no such helper exists; `commitStepOutputs` has none either. A non-git dir surfaces as `git-failure` through `gitStatusPorcelain`, same as the step-commit funnel.
- P1's gate-half assertions (`out-gate` clean) are unverifiable until U2 lands, since the test aborts at the out-sys assertion; the same commit path is proven green via step-commit-baseline's checkpoint tests logging `[phase-close] committed ...`.

## Unverified criteria

- Criterion 1 checkpoint half (`out-gate` sweep at approval) — blocked by P1's earlier out-sys assertion (U2-owned); backing behavior verified through the `[phase-close] committed` lines in C3a/C3c/C2b checkpoint runs.
- Criterion 3's checkpoint path to 'completed' — collectClosingRoots-at-completed is implemented but no checkpoint test reaches 'completed' yet (P3 exercises the posttool site, U2-owned).
