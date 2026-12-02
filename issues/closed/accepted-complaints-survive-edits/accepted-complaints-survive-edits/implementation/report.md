# Implementation report — accepted-complaints-survive-edits

Serial-solo run (config `implement: subagents`, every wave holds one unit): implement A implemented the leaf itself, no workers, no sub-briefs.

## Base and head

- Base: `c87d6f386f` (origin/main at implement end).
- Committed head: `9a385dd4bf` (`akrogon verify` receipt names this head green).
- Branch commits: `0d9081289c` criterion tests (planning-era red-first), `aec1d0224f` two planned-test corrections, `aa9bb8ee88` product implementation (D1–D3) plus docs and the unit-dispatch correction, `e18289af83` walk-history test correction, `9a385dd4bf` video-intake lane location fix plus its one assertion.
- Refresh: rebased mid-pass from base `650ef45626` onto `c87d6f386f` (prior head `485fc0a8fb`, new head `9a385dd4bf`); no conflicts, the intervening `audit-ttl-reader` merge touches no owned surface.

## Changed files and reasons

- `.claude/hooks/infrastructure/verification-gates.ts` — the input manifest is never a currency binding: `problemRecordContext` no longer computes or writes `ctx.manifest`; `bindingsFor` no longer copies it. The evaluator computation in the same branch is kept.
- `.claude/hooks/infrastructure/residue-triage.ts` — deleted `manifestCurrent` and its `bindingsCurrent` call (the stored `manifest` field is never read; it is never stripped, so `bindings_sha` values still match). `applyAnswerToState` refuses `good enough` whose artifact bytes or attempt/evaluator/build binding no longer matches, naming the first failing check in the order artifact, attempt, evaluator, build, writing nothing; `fix` answers skip the chain. Exported `unitScopeCovered(runUnitIds, scopeUnits)` extracted from `runCoversFinding`'s unit-coverage tail; `runCoversFinding` delegates and keeps its entry-window clause.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `consumeGateRunSideEffects` retires orphan checker complaints (no pending record) on `unitScopeCovered` alone, no entry-window clause; pending-backed retirement keeps `runCoversFinding` unchanged. Retirement still requires a completed current run of the same skill/gate/phase not producing the finding.
- `.claude/hooks/validation/validate-video-intake.ts` — leftover problems locate at the artifact path (the declared source; undeclared holds already were the path) instead of the use-id. The leftover contract's location is the artifact whose `evidence_revision` anchors it; a use-id is not a file, so artifact currency never read accepted and every intake acceptance was born void — the new refusal would otherwise deadlock operator acceptance.
- `.claude/workflow/scripts/record-residue-acceptance.ts` — header comment documents the refusal contract (the script already carried the refused shape and skips the pending-gate delete on refusal).
- `.claude/workflow/orchestrator/residue-triage.md` — orphan-retirement sentence in the rerun paragraph; new paragraph stating the manifest is not a currency binding, what still voids an acceptance, re-entry re-answer behavior and refusal semantics.
- Test files (all trailers on their commits): `.claude/hooks/tests/residue-gate-runner.test.ts`, `.claude/hooks/tests/residue-triage.test.ts`, `.claude/hooks/tests/residue-verdicts.test.ts`, `.claude/workflow/scripts/check-residue-acceptance.test.ts` (planning-era criterion tests); `.claude/hooks/tests/residue-verdicts.test.ts` and `check-residue-acceptance.test.ts` (implement corrections against real output); `.claude/hooks/tests/unit-dispatch-signal-close.test.ts` (ctx.manifest assertions dropped per design); `.claude/hooks/tests/validate-video-intake.test.ts` (one location assertion per the leftover contract); `.claude/hooks/tests/phase-aware-residue.test.ts` (walk-history acceptance seeded directly since the post-drift CLI answer now refuses by design).

## Done-criteria proof

All proofs ran through `akrogon run-check` on the committed head `9a385dd4bf`; captures under this folder.

| Criterion | Test | Proof |
|---|---|---|
| 1. Manifest byte edit leaves accepted disposition intact; other-skill Skill dispatch admitted | `residue-gate-runner.test.ts` "c1: accepted complaint survives input-manifest byte edits and admits other skills" | `final-c1c2` exit 0, 34 tests pass across residue-triage + residue-gate-runner |
| 2. Pre-change stored complaint with stale `bindings.manifest` reads accepted | `residue-triage.test.ts` "stored manifest binding is ignored..." plus the flipped "manifest edits are ignored" case | `final-c1c2` exit 0 (same run) |
| 3. Refused re-answer names first failing check, writes nothing, keeps pending entry | `check-residue-acceptance.test.ts` five refusal cases (artifact, artifacts binding, attempt, evaluator, build) | `final-c3c4c5` exit 0, 42 tests pass across check-residue-acceptance + residue-verdicts |
| 4. Re-answer of re-entry-only void records and reads accepted | `check-residue-acceptance.test.ts` re-entry re-answer case | `final-c3c4c5` exit 0 (same run) |
| 5. Completed current run retires complaints it doesn't report, incl. orphans | `residue-verdicts.test.ts` c5 block: pending-backed retirement, unit-scoped orphan retirement, unattributed orphan retiring only under an unscoped run | `final-c3c4c5` exit 0 (same run) |

## Checks run

- `head-typecheck` — `bun run hooks:typecheck`, exit 0.
- `final-selftest` — `bun run hooks:selftest`, exit 0, **6221 tests, 0 fail** across 402 files (~85s).
- `akrogon verify` on the committed head — setup exit 0, cheap exit 0, `verify leaf 9a385dd4bf...: green`; receipt and captures in this folder.
- Red evidence for the criterion tests was recorded during plan.synthesis in `plan.md` and the `check-plan-*.log` captures: natural reds at base for C1/C2/C3/C5, C4 red only under the intentional naive void-refusal break (discarded), C5 control red under the ignore-coverage break (discarded).

## Implement-time discoveries

- The video-intake lane wrote leftover locations as use-ids; artifact currency could never evaluate them, so every intake acceptance was born void (verified at base: disposition `void` immediately after a recorded answer). Fixing the lane's location to the artifact path makes acceptance genuine: undrifted reads accepted+current, drifted reads void, re-answer after drift refuses naming `artifact`. Probe output captured in this pass's transcript; behavior also covered by the repaired AC2+AC3/AC4 tests.
- The phase-aware walk-history test answered through the CLI after the binding rotted — exactly the flow the brief's criterion 3 forbids; the history record is now seeded directly.

## Known limitations

- Existing consumer states carrying video-intake acceptances keyed by the old use-id locations were void anyway; the new ids orphan the old problems, which merge-sync clears on the next gate evaluation. No migration needed.
- `hooks:selftest` is not part of the configured `cheap` lane; it was run directly and is green on the head. No advisory checks are configured.
- No credentials were required; no operator blockers.

## check.fix pass (2026-12-02) — B-F1 video-use complaint collapse

Finding (review-B.md): two declared `use_id` values of one source video collapsed into one triage complaint because the artifact-path location, constant obligation and shared byte revision hashed to one id. B proved it with a real optimizer run: one answer released both uses. Handed to A as a code-plus-proof pair.

Repair commits (on the rebased head):
- `e6172d184b` reproduction test `two uses of one source keep separate complaints and separate acceptances` plus the two obligation-pin corrections in `validate-video-intake.test.ts`, committed red first (`check-fix-repro-red-2`: reproduction red with `problems` length 1 instead of 2, AC2+AC3 and AC4 pins red) before the fix, `Test-Change:` trailer citing B's real-output proof.
- `4582ea625b` product fix by worker u1 (brief `implementation/brief-1.md`, worktree `accepted-complaints-survive-edits-u1`, one commit cherry-picked): `leftoversFor` writes `obligation` as `video-intake-convert:<use_id>`, so per-use identity survives while `location` stays the artifact path and byte currency keeps evaluating the real source. The gate loop derives ids from the leftover parts, so no other change was needed. Worker evidence: `check-w1-video-intake: 0` (12/12 pass, run twice).

Refresh inside this pass: `drop-log-collision-guard` landed on main during the worker run, moving the base from `c87d6f386f` to `db45017f0a` (prior head `5a31a3991e`, new head `4582ea625b`); no conflicts and no overlap with owned surfaces. The worker's first `run-check` waited in admission behind the sibling leaf's exclusive land, then proceeded — normal concurrency, recorded for the review.

Proof on the rebased committed head `4582ea625b` (all through `akrogon run-check`):
- `fix-video-final` exit 0: full `validate-video-intake.test.ts` green (12 tests), including the reproduction and both corrected pins.
- `fix-c1c2` exit 0 (34 tests), `fix-c3c4c5` exit 0 (54 tests, now including the video-intake file), `fix-typecheck` exit 0.
- `fix-selftest` exit 0: 6215 tests, 0 fail across 402 files (~82s).
- `akrogon verify` on the committed head: `verify leaf 4582ea625b...: green` (setup 0, cheap 0).

Behavioral consequence recorded for review: the obligation string of video-intake complaints changes shape from `video-intake-convert` to `video-intake-convert:<use_id>`. Nothing outside `validate-video-intake.ts` matches the constant (grep-verified across `.claude`, tests included). Complaint ids for intake holds change once more, with the same harmless orphaning as the location fix: pre-leaf acceptances never took effect.
