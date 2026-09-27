# Brief 2: critical section, advance, entry, checkpoint approval

## 1. Goal

Build the single progression writer. Plan D1 (`withProgression`), D2 (one advance with expected `from` plus fresh time), D3 part (missing-time stop), D12 part (entry function), D14 (checkpoint approval inside it).

## 2. Numbered acceptance criteria

1. `withProgression<Result>(fn)` owns the one `mutateHookStateStrict` callback: re-reads state.md from disk, parses snapshot plus content, calls `fn(state, snapshot, content)`, performs the single state.md rewrite the callback requests, returns the callback result. It never calls `setCheckpointGate`, `initCohortTracker`, `recordCohortPhaseCompletion`, or any nested `mutateHookStateStrict` helper.
2. Advance writes `current_phase_index` and fresh `phase_entered_at` (`Date.now()`) in the same frontmatter rewrite, slot-aware (current slot to first index of next slot, else `completed`); it advances only when the expected `from` phase is a member of the current slot.
3. Active blueprint state without finite `phase_entered_at` stops with one message naming the state file and `enter-blueprint.ts`.
4. Entry function refuses while any blueprint-mode record is unfinished (naming each key), deletes the previous blueprint's records, writes step 5 fields plus `blueprint_bindings`, index 0 or the declared entry index, fresh time, and clears `checkpoint_gate` plus state.md pending-checkpoint lines in the same callback. Missing or undeclared binding key refuses `BLUEPRINT_BINDING_INVALID`; undeclared `--at` refuses `ENTRY_PHASE_NOT_DECLARED`.
5. `resolveCheckpointGate` approve path validates, advances, and clears its gate inside `withProgression`; both satellite `resolve-gate.ts` scripts use that path with no direct counter write.
6. Record deletion on phase exit: when an advance leaves a phase, blueprint-mode records for that phase are deleted inside the same callback.
7. Git-signal emission stays outside `withProgression` (callers emit after a validated transition returns).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-checkpoint.ts` (sync near :51, gate near :114, approve near :182, advance near :316)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-core.ts` (`mutateHookStateStrict`)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/phase-actor.ts` (snapshot with `phaseEnteredAt`/`blueprintBindings` from brief-1, slot helpers)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/userprompt/userprompt-controls.ts` (checkpoint handle)
- Copy pattern: `claimDispatch` in `hook-state-tracking.ts` for a minimal `mutateHookStateStrict` callback with no nested calls.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `hook-state-checkpoint.ts`: add `withProgression`, `advanceFromChecked(from, phases, snapshot, content)`, `enterBlueprintChecked(...)`; rewrite `advancePhaseFromSnapshot`/`advancePhase` as thin wrappers or replace callers (keep old exports only if callers outside this leaf need them, else remove); inline gate object plus cohort tracker object assignments on `state`; fold the pending-checkpoint body block into the same state.md write; delete exited-phase blueprint records inline.
- `userprompt-controls.ts`, `admin-satellite-approve/scripts/resolve-gate.ts`, `admin-satellite-reject/scripts/resolve-gate.ts`: route approve through the new path.
- Interfaces from brief-1: `snapshot.phaseEnteredAt`, `snapshot.blueprintBindings`, `parseBlueprintBindings`, `parseBlueprintEntryPhases`. Blueprint-mode record test: read the handoff file at `record.handoff_path`, `mode === 'blueprint'`.
- `withProgression` signature: `(fn: (state: HookStateData, snapshot: WorkspaceStateSnapshot, content: string) => Result) => Result`.

## 5. Do-not, reasons and exceptions

- Do not touch `posttool-core.ts`, `skill-completion.ts`, `bindDispatchAgent`, CLIs, guard, or resolver; later units own them. Exception: revised brief.
- Do not call any `mutateHookStateStrict` helper from inside `withProgression`; nested locking breaks the single-callback design. Exception: none, inline the assignment.
- Do not backdate or infer entry time from mtime; always `Date.now()`. Exception: none.
- Do not run the full suite; section 7 only. Exception: none.
- Reasons restated: split ownership avoids collisions, one callback is the locked design, fresh time is the restart fix, and the full suite belongs to B. Exceptions restated: revised brief authorizes scope change; otherwise return a mismatch.

## 6. Ordered steps

1. `hook-state-checkpoint.ts` core (criteria 1-4, 6, 7): write `withProgression`, advance, entry with inline assignments; derive a small temp-state test first (advance writes both fields, missing time stops, wrong `from` refuses), show red then green.
2. Checkpoint approval routing (criterion 5): rewire the three call sites, verify no remaining direct `current_phase_index` write in them.
3. Run section 7, paste output.
- Advisory size: about 4 files and under 16 turns.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, the temp-state red/green evidence is pasted, and section 7 output is pasted. Note the exact exported names for the CLI unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
