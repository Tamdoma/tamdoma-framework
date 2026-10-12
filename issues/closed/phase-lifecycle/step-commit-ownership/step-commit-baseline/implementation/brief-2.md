# Sub-brief 2 — U2: call-site rewiring to the frozen list

## 1. Goal

Implement plan D4 (call site), D7, D9, D11: every `commitStepOutputs` caller passes the completion-frozen list (or unproven roots) instead of `resolveStepOutputs` paths; verified completion freezes first. Worker worktree: `/home/ivan/.akrogon/worktrees/framework/step-commit-baseline-u2`. Depends on U1 (landed on the lane): `SkillDispatch.baseline/frozen/frozen_error`, `FrozenStepFile`, `freezeStepOutputs`, new `StepCommitArgs`/`StepCommitResult`.

## 2. Acceptance criteria

1. `commitVerifiedStepOutputs` (`.claude/hooks/posttool/skill-completion.ts` ~322-350): for a non-manual, non-internal dispatch with `position !== null`, calls `freezeStepOutputs(dispatch.window_key)` when `dispatch` is set, then calls `commitStepOutputs` with `files: dispatchRecord.frozen ?? []` and `unproven` naming the record's declared roots and reason: `'baseline-missing'` when `record.baseline` is absent or has `error`, `'outputs never frozen'` when `record.frozen` and `record.frozen_error` are both absent, `'freeze failed: <frozen_error>'` when `frozen_error` is set. `dispatch === null` → `files: []`, `unproven: [{roots: resolveStepOutputs(handoff), reason: 'baseline-missing'}]`. Reads the record AFTER freeze (`resolveDispatchByWindowKey(dispatch.window_key)` — the passed object is a stale snapshot).
2. Checkpoint approval (`.claude/hooks/infrastructure/hook-state-checkpoint.ts` ~335-390): `latestCompletedPhaseHandoff` becomes a record lookup (return the record or `{record, handoff}`); `commitOutputs`/`commitStepOutputs` args become the record's `frozen` (empty list ⇒ hold-style 'outputs never frozen' per U2 rule 1 reason rules) with `unproven` derived the same way; commit key/index/total unchanged. The commit context still resolves inside `withProgression` before `deleteBlueprintPhaseRecords`.
3. `advance-phase.ts` (~850-930): the commit-context block unifies to: for every record in `records` with `completed_at !== undefined`, append `record.frozen ?? []` to `commitFiles` and the record's `unproven` (same reason rules) to `commitUnproven`; this single loop covers `--manifest`, `--gate-handoff`, and plain closes. `manifestUnitOutputPaths` and the `resolveStepOutputs(gateHandoff)` path are deleted; `AdvanceDecision.commitOutputs` becomes `commitFiles: FrozenStepFile[]` + `commitUnproven`.
4. No call site scans declared folders for candidates; the frozen list is the only candidacy source.
5. Hold reasons surfaced to the operator are the strings in criteria wording: `'baseline-missing'` prefix for capture absent/failed, `'content drift'` for post-freeze mismatch, `'changed since baseline'` for pre-existing-file edits, `'overlapping dispatch'` for C4, `'outputs never frozen'` for records that completed before freeze existed or under blocked disposition.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` lines 290-360 (`commitVerifiedStepOutputs`, `processVerifiedSkillCompletion`, `processDirectSkillCompletion`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` lines 300-400 (approval commit block) and 555-610 (`latestCompletedPhaseHandoff`, `deleteBlueprintPhaseRecords`)
- `.claude/workflow/scripts/advance-phase.ts` lines 340-365 (`manifestUnitOutputPaths`), 690-710 (`decide`), 840-950 (commit context + `main`)
- `.claude/hooks/infrastructure/step-commit.ts` and `step-baseline.ts` (the new contract from U1 — read what landed)
- `.claude/hooks/tests/step-commit-baseline.test.ts` (the criterion contract: C2/C3a/C3b/C4/C6 drive through your callers)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly:
- `.claude/hooks/posttool/skill-completion.ts`
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
- `.claude/workflow/scripts/advance-phase.ts`

Shared helper (put in `step-baseline.ts` if U1 left it free, else a small local function in each file — prefer ONE helper in step-baseline.ts, e.g. `commitSourcesFor(record: SkillDispatch | null, declaredRootsFallback: string[]): {files: FrozenStepFile[]; unproven: {roots: string[]; reason: string}[]}` that encodes the reason rules from section 2 item 1; keep it small and honest).

`freezeStepOutputs(windowKey)` is already implemented by U1 in `step-commit.ts`. Where you call it: inside `commitVerifiedStepOutputs`, before building commit args, inside the existing fail-open `try` at the caller (the whole `commitVerifiedStepOutputs` body already sits behind caller try/catch; keep the fail-open shape).

For `advance-phase.ts`: `PhaseRecord` entries already give `{key, record, handoff}`; filter `record.completed_at !== undefined`. Delete `manifestUnitOutputPaths` entirely and remove `resolveStepOutputs` import if unused. The `AdvanceDecision` type changes — update `main()`'s `commitStepOutputs` call accordingly.

## 5. Do-not, reasons and exceptions

- Do NOT touch step-commit.ts/git-ops/hook-state-core/hook-state-tracking/declared-output-window (U1 owns them; if an interface gap appears, return a mismatch). Exception: you MAY add the small `commitSourcesFor` helper to `step-baseline.ts` if it exists; otherwise keep caller-local code.
- Do NOT edit test files: U3 owns them.
- Do NOT commit unproven files with a warning; a record without frozen contributes only `unproven` roots (criterion 6, locked 2a).
- Do NOT freeze lazily inside `commitStepOutputs` — freezing belongs to completion (criterion 3).
- Do NOT keep `resolveStepOutputs` calls in checkpoint/advance-phase: handoff-driven candidacy is exactly the defect being fixed. `resolveStepOutputs` is still legit for DERIVING a legacy record's roots for `unproven` reporting.
- Return a mismatch with evidence rather than changing scope; exception: revised brief from A.
- Reasons restated: the frozen list is the sole candidacy source; caller-side holds are reporting, never scanning for ownership; fail-open stays fail-open.

## 6. Ordered steps (~3 files, ~15 turns)

1. `skill-completion.ts`: freeze + new commit args in `commitVerifiedStepOutputs` (AC1, AC5).
2. `hook-state-checkpoint.ts`: record-returning helper + commit-context swap (AC2, AC4, AC5).
3. `advance-phase.ts`: unified completed-record loop, delete `manifestUnitOutputPaths`, update `AdvanceDecision` + `main` (AC3–AC5).
4. Run `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts`: C1, C2, C3a, C3b, C4, C6 should now pass; C5 passes if U1's contract landed (if not, mismatch back). Do not edit the test.

## 7. Commands

```sh
AKROGON_BASE=1b8d3a4373f3a6b898d1634b330a83ac5465a056 bun run test:changed
```
Run inside the worker worktree after `bun install --frozen-lockfile --backend=copyfile`. Targeted check: `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` — all 7 tests expected green after your work; report exact output either way.

## 8. Done-when, evidence and report

All 7 baseline tests green (or an explicit pasted failure analyzed as a U1 defect → mismatch). Report changed files/reasons, pasted test output, limitations, unverified criteria. Commit on the worker worktree HEAD; return the commit SHA. No `src/test-files.ts`-matched file touched → no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
