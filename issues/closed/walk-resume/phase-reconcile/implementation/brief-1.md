# Worker brief U1 — Reconcile core

Worktree: `/home/ivan/.akrogon/worktrees/framework/phase-reconcile-u1` (detached at leaf HEAD `bb5e674fb`, which already contains the red test commit). Run `bun install --frozen-lockfile --backend=copyfile` there before tests.

## 1. Goal

Implement plan decisions D1–D5, D7, D8 and the two D6 message sites inside `hook-state-checkpoint.ts` from `/home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/plan.md` (read it). Brief criteria 1–6, 8 and the advance-phase/missing-entry-time/gate-approval parts of criterion 7.

## 2. Acceptance criteria

1. `runReconcile()` in `phase-advance-decisions.test.ts` resolves a saved `phase` name to its index in the effective sequence and writes `current_phase_index` in one `withProgression` transition, keeping a finite `phase_entered_at`; a realigned walk then closes via `runDecide` once a record opened after entry completes. (C1, C4-second-half)
2. Live references remap by their own name in that write: `checkpoint_gate.phaseIndex` and `checkpoint_gate.phase_entered_at`, `cohort_tracker.slotIndex`. `checkpoint_outcomes` keys/values are byte-identical after. Dispatch records (`skill_dispatches`) are identical before/after. (C2, C6)
3. Saved name absent or matching twice → `{ status: 'refused' }` with the saved name and candidate phase names in the message; `state.md` and `.hook-state.json` byte-identical. (C3)
4. `phase_entered_at` absent/non-finite → fresh `phase_entered_at` (Date.now()) of the same phase; refused first while a blueprint-mode record for that phase is unfinished (naming each key). (C4)
5. Saved phase `skill: manual` + `checkpoint: true` with no live gate → arm via `armManualCheckpointGateForPhase` bound to the new index + effective entry time; `resolveCheckpointGate({action:'approve'})` then advances. (C5)
6. Fully consistent walk → `{ status: 'noop' }`, both files byte-identical. (C8)
7. `missingEntryTimeStop` message names `.claude/workflow/scripts/reconcile-phase.ts` (not enter-blueprint); `resolveGateTransition` mismatch message appends the reconcile pointer; `decide()` in `advance-phase.ts` refuses `phases[snapshot.currentPhaseIndex]?.name !== snapshot.phase` naming `reconcile-phase`; plain close (`!needsGate && !needsManifest`) counts only records `opened_at > enteredAt`. (C7)
8. `bun .claude/workflow/scripts/reconcile-phase.ts` exits 2 on any argument (usage), 0 printing `reconcile-phase: <summary>` on realign, `already consistent` on noop, 1 with `reconcile-phase: refused: <message>` on refusal.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — copy `enterBlueprintChecked`'s shape (refuse helper, deferred `write` transform, `armManualCheckpointGateForPhase`, `applyPendingCheckpointToStateContent`); `missingEntryTimeStop` :678; `resolveGateTransition` mismatch ~:314.
- `.claude/hooks/infrastructure/phase-actor.ts` — `parseEffectivePhases`, `computePhaseSlots`, `getSlotForPhaseIndex`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState`, `CohortTracker`, `blueprintHandoffForRecord` (already imported in checkpoint).
- `.claude/workflow/scripts/enter-blueprint.ts` — CLI shape to copy for `reconcile-phase.ts` (USAGE, `withLeaseLock(null, () => withProgression(...))`, exit codes).
- `.claude/workflow/scripts/advance-phase.ts` — `decide()` plain branch ~:750-780.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — the 15 new red tests at the tail of the file are the contract; `runReconcile` requires `reconcileChecked` from `../infrastructure/hook-state`.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/hook-state.ts` (export `reconcileChecked` + its type), `.claude/workflow/scripts/reconcile-phase.ts` (new), `.claude/workflow/scripts/advance-phase.ts` (stale-tuple refusal + entry-scoped plain close only).

Interface: `reconcileChecked(state: HookStateData, snapshot: WorkspaceStateSnapshot, content: string): ProgressionOutcome<ReconcilePhaseResult>` with `ReconcilePhaseResult = { status: 'realigned'; changes: string[]; freshEntry: boolean; armed: string | null } | { status: 'noop' } | { status: 'refused'; message: string } | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>`. All refusal checks run before any write/mutation. `armed` is the armed phase name or null; `freshEntry` true when a new `phase_entered_at` was written.

Prerequisite: none (wave 1). Shared test resource: none (test file per-test temp roots). Depends on: nothing.

## 5. Do-not, reasons and exceptions

- No test edits — tests are locked; a red planned test after your code lands is a mismatch to return. Exception: none.
- No `reconcile` on any read path; no automatic repair inside `getCurrentPhaseIndex` or validators. Exception: none — that's U2's dispatch block.
- `validate-phase-sequence.ts`, `validate-progression-tuple.ts`, `posttool-core.ts`, `startup.md`, `invoke-contract.md` are owned by other units — do not touch. Exception: none.
- Never delete blueprint dispatch records; `deleteBlueprintPhaseRecords` is not called here. Exception: none.
- A gate whose `phase` name is absent or duplicated in the effective sequence refuses the whole operation (atomic). A tracker whose names no slot covers is dropped (not refused) — that is the one asymmetry; encode it only if a test needs it (none do).
- Reasons/exceptions restated: scope creep and read-side repair are refused because the design locks them out; any conflict returns to A as a mismatch with evidence, resolved only by a revised brief.

## 6. Ordered steps

1. `hook-state-checkpoint.ts`: add `ReconcilePhaseResult` + `reconcileChecked` (resolution checks → name resolution → fresh-entry record veto → live-reference remap → arm check → deferred write). Edit `missingEntryTimeStop` and the `resolveGateTransition` mismatch message. (~1 file)
2. `hook-state.ts`: export `reconcileChecked` and `ReconcilePhaseResult`.
3. `reconcile-phase.ts`: CLI wrapper modeled on `enter-blueprint.ts`.
4. `advance-phase.ts`: stale-tuple refusal in `decide()`; `opened_at > enteredAt` filter on the plain-close `completed`/`unfinished` filters.
5. Run the targeted tests; commit.

Advisory size: ~4 files, under 30 turns.

## 7. Commands

- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts`
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts`

Run inside the unit worktree. Keep output through `akrogon run-check --name u1-decisions -- <cmd>` and `--name u1-replays -- <cmd>`; cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All new reconcile tests in the two files green; the two message sites name `reconcile-phase`; CLI behaves per criterion 8; commit(s) on the detached worktree HEAD with the commit ID in the report. `advance-phase.ts` changes existing (non-test) file only — no `Test-Change` trailer needed; the test files were committed already by A, do not touch them.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
