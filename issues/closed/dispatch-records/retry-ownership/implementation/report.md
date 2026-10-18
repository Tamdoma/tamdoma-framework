# retry-ownership — implementation report

Serial-solo pass (every plan wave holds one unit; no workers, no sub-briefs).

- Base: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9` (`AKROGON_BASE` after refresh)
- Head: `14fbf2a79` (amended from `b47905e7c` to put the `Test-Change:` trailer's reason on one line; diff identical)
- Prior head `997073c27` on prior base `bfa6c4fbb` was rebased onto `origin/main` `fabb2d1be` (denied-dispatch landed mid-pass); conflicts in `hook-state-tracking.ts` and `declared-output-window.ts` resolved keeping both sides: denied-dispatch's `caller_agent_id`/`caller_transcript_path`/`not_started` fields plus this leaf's `work_identity` and preserved proof fields.

## Changed files and why

- `.claude/hooks/infrastructure/hook-state-core.ts` — `WorkIdentity`, `TerminalOutputSnapshot` types; `SkillDispatch` gains `work_identity`, `terminal_snapshot`, `verified_units`; `AttemptRecord` gains `baseline`, `terminal_snapshot`, `work_identity`, `completion_outcome`.
- `.claude/hooks/infrastructure/step-baseline.ts` — `captureTerminalSnapshot(roots)`: snapshot of blocked attempt's bytes; a failed/empty scan sets `error` so the attempt is never an eligible claimant.
- `.claude/hooks/pretool/declared-output-window.ts` — `workIdentityFor()` fixed at admission (skill, handoff path, blueprint, bindings, phase, phase_entered_at, sorted units); passed to `openDeclaredOutputWindow`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `DispatchIdentity.work_identity`; record stores identity + `caller_*` (merged); `preserveAttemptRecord` copies the four proofs and keeps denied-dispatch's `extra` parameter; `finalizeDispatch` extras; `recordDeclaredRoots` exported.
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-exports.
- `.claude/hooks/posttool/skill-completion.ts` — `stampVerifiedUnits` writes done-unit coverage before `processVerifiedSkillCompletion` (the freeze inside the step commit reads it before finalize runs); finalize captures the terminal snapshot on blocked and clears coverage on blocked.
- `.claude/hooks/infrastructure/step-commit.ts` — `resolveRetryTransfers` inside `freezeStepOutputs`: claimants = attempt records of this window; precedence order multiple-claimants → no snapshot → identity mismatch → dirty at predecessor admission → hash mismatch → outside retry roots → unverified unit → commit; merges into classified frozen list before overlap holds.
- `.claude/hooks/tests/step-commit-retry-ownership.test.ts` — two fixture-ordering corrections (see Test-Change trailer on the feat commit).

Unchanged per plan: `commitSourcesFor`, `advance-phase.ts`, `bindDispatchAgent`, `resolveCheckpointGate`.

## Commands run and results

| Command | Commit | Result | Artifact |
|---|---|---|---|
| `akrogon run-check --name 'retry-ownership-criterion-tests' -- bun test .claude/hooks/tests/step-commit-retry-ownership.test.ts` | b47905e7c | 12 pass / 0 fail | implementation/check-retry-ownership-criterion-tests-1792271402506-1139315.log |
| `akrogon verify` | b47905e7c | green | implementation/check-cheap-1792271463084-1157512.log |
| `akrogon run-check --name 'retry-ownership-neighbors' -- bun test <9/6 suites>` | b47905e7c | 36 pass / 13 fail (6-file set) | implementation/check-retry-ownership-neighbors-1792271407056-1140090.log |
| `bun run hooks:typecheck` | b47905e7c | clean | (no log; run as part of cheap too) |

Neighbor-suite red is pre-existing cross-file interference, not this leaf: the identical 6-file command run against base `fabb2d1be`'s `.claude/hooks/` reproduces the same 13 failures (PATH/git-ENOENT cascade starting in earlier files; each suite passes standalone). Same observation pre-rebase on base `bfa6c4fbb` (25 fails across the 9-file set, identical base/head).

Earlier pass evidence (pre-rebase, on 997073c27 / base bfa6c4fbb): criterion tests green log `check-retry-ownership-criterion-tests-1792271316792-1088503.log`; `cheap` exit 0 log `check-cheap-1792271284677-1053117.log`. Rerun after rebase per refresh rule; both green on the new head.

Wall time: `akrogon verify` ≈ 4 min; `cheap` ≈ 3 min; criterion tests < 1 s; neighbors ≈ 3 s.

## Done-criteria mapping

- C1 (unmoved pages transfer, AR keeps baseline+snapshot): T1.
- C2 (rewritten page commits retry bytes): T2.
- C3 (dirty-at-admission/hash-mismatch/multi-claimant/outside-roots/no-snapshot holds): T3a–T3e.
- C4 (post-verification drift caught by commit-time check): T4.
- C5 (unrelated untracked file still held): T5.
- C6 (evidence survives same-key replacement): T1 (AR assertions) — replacement preserves all four proof fields.
- C7 (unfinished predecessor leaves no snapshot): T7.
- C8 (different walk entry → different identity → hold): T8.
- C9 (unverified unit → hold): T9.

## Known limitations

- A passed completion's `verified_units` is stamped just before the verified-completion path and cleared by finalize on a blocked disposition; a record that never reaches finalize keeps the speculative stamp but is ineligible anyway (no terminal snapshot for claimants requires snapshot+identity first).
- `resolveRetryTransfers` runs one extra `git status` when claimant roots extend outside the retry's declared roots; a failed extra scan narrows candidates rather than failing the freeze.

No unverified criteria. No operator-only blockers. No lessons learned applicable.
