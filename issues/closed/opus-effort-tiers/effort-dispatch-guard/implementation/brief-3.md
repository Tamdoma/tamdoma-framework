# Brief 3: completion plus enforcement

## 1. Goal

Wire evidence into `completeDispatch` and block new spawns on outstanding effort failures. Covers plan D5, D7, D8 and steps 8, 13, 21.

## 2. Numbered acceptance criteria

1. `CompleteDispatchContext` gains `effortEvidence`. `completeDispatch` classifies and persists the evidence record right after `claimDispatch`, before the killed-worker return and all other terminal branches, so a missing log still leaves a record. Verified by `effort-failures.test.ts` and existing completion tests.
2. `mismatch` or `unverified` writes `effort_failures[dispatch_id]`. Progression requires `verified` or `no-model-request`. `unverified` stores `deferred_progressions[dispatch_id]`; `mismatch` defers nothing. Verified by targeted tests.
3. Ordinary gate resolution touches only `pending_verification_gate` and cannot clear an effort failure. Slot release still runs on every branch. Verified by targeted tests.
4. `verification-gate-failure.ts` blocks Skill spawn while any effort failure exists, lists every failure in the message, and allows a re-run of the same skill, phase, and handoff path. Verified by `effort-failures.test.ts`: two concurrent failures both listed, unrelated success clears neither, single reconcile clears one, re-run allowed.
5. `bun run hooks:parity` stays green.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/posttool/skill-completion.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/effort-evidence.ts`
- Pattern to copy: `claimDispatch` then terminal logic then `finalizeDispatchRecord` in `skill-completion.ts`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit or create only:

- `.claude/hooks/posttool/skill-completion.ts`
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`
- `.claude/hooks/tests/effort-failures.test.ts`

Binding behavior:

- `effortEvidence?: EffortObservationInput` on `CompleteDispatchContext`. When absent and no dispatch expected pin exists, still persist an `unverified` record with reason `missing-evidence-input` rather than skipping.
- `expected` source: `dispatch.expected_pin` when present, else the pending inline completion `expected` when the caller supplies it via a new optional `expectedPin` field, else `unverified`.
- `dispatch_id`: `dispatch.session_id:dispatch.tool_use_id` when `tool_use_id` exists, else `session:window_key`. Keep stable within one dispatch.
- On `unverified`: `putDeferredProgression(dispatch_id, { skillName, logPath, handoff_path })` only when `logPath` exists. On later `verified` for the same `dispatch_id`, the CLI (brief 4) takes and applies it once.
- On `verified` for a re-run (same skill, phase, handoff path), clear only the matching failure entries, not all.
- Rule change: keep the existing ordinary-gate block first, then check `listEffortFailures()`. Block message format: `Effort failure for <skill> (<dispatch_id>): <status>. ... Re-run skill "<skill>" phase "<phase>" to clear.` with one line per failure. Re-run match is case-insensitive skill plus exact phase plus exact handoff path when the failure has one.

## 5. Do-not, reasons and exceptions

- Do not touch pretool, subagentstop, posttool entrypoints, CLIs, or checksums. Reason: brief 4 owns them. Exception: none.
- Do not use `setPendingVerificationGate` for effort failures. Reason: keyed per dispatch, separate from the single ordinary gate. Exception: none.
- Do not change progression for non-effort paths. Reason: minimal diff. Exception: the one `effortEligible` condition.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no entrypoint/CLI/checksum edits, no ordinary gate for effort, minimal progression change, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Write `effort-failures.test.ts` rule cases first (two failures, unrelated success, single clear, re-run allow), watch fail. File plus AC4.
2. Extend the rule to green. File plus AC4, AC5.
3. Write completion evidence cases (mismatch blocks progression, `unverified` defers, killed worker still records, ordinary pass does not clear effort), watch fail. File plus AC1, AC2, AC3.
4. Extend `skill-completion.ts` to green. File plus AC1, AC2, AC3.
5. Run typecheck, failures tests, and the changed-test gate. Advisory size: 3 files, under 14 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-failures.test.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted output. Name the `dispatch_id` construction and the re-run match rule for brief 4.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Repair notes (check.fix round 1)

- Review-B F1: `isEffortFailureRerun` must normalize BOTH sides (`failure.handoff_path` is stored raw with leading slash). Add a leading-slash re-run regression case to `effort-failures.test.ts`. Criteria unchanged, AC5 strengthened.
