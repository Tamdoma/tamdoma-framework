# Sub-brief 1 (W1-U1): delete-not-preserve sweep at all three leave sites

## 1. Goal

Implement plan decisions D1–D4: `deleteBlueprintPhaseRecords` deletes the leaving phase's
history plus every walk phase outside the new slot, across all eight state classes, and all
three leave call sites pass the new signature. No preservation into `attempt_records` from the
leave path.

## 2. Numbered acceptance criteria

1. `deleteBlueprintPhaseRecords(state, blueprint, phases, nextPhaseName)` deletes:
   - `skill_dispatches` records whose parsed handoff matches `blueprint`
     (`sameBlueprintIdentity`), is `mode: 'blueprint'`, and whose `phase` is a declared walk
     phase not in the entered slot's retained set.
   - `attempt_records` entries attributed the same way (handoff file, same predicate), plus
     the leaving phase's `phase`-field items below.
   - `triage_problems`, `hard_breaks`, `effort_failures`, `pending_verification_gates`,
     `gate_runs` whose own `phase` is a declared walk phase not in the retained set.
   - `pending_verification_gate` (singular) when its `phase` is in that sweep set.
   - `residue_acceptances` whose own `phase` is in the sweep set OR whose `problem_id` names a
     deleted triage problem.
2. `keep` = `slotRetention(phases, nextPhaseName)` — new-slot items of every class survive.
   Records whose handoff phase is not a declared walk phase of `phases` survive; handoff files
   missing or unparsable leave both record kinds untouched; phases like `'unknown'` survive.
3. The three callers pass `(state, blueprint, phases, nextPhaseName)` and call it once (no
   per-departed loop): `decide` in `advance-phase.ts` uses `phaseResolution.phases` +
   `advancement.to`; `posttool-core.ts` `checkedProgression` uses `progression.phases` +
   `advancement.to`; `resolveCheckpointGate` uses `phaseResolution.phases` + `advancement.to`.
   The `advancement.to !== 'completed'` guard stays at all three sites.
4. `preserveAttemptRecord` is NOT called from the leave path; it stays exported for its other
   callers (`reconcileDeniedDispatchesInState`, TTL prune, retry replacement).
5. All tests in `phase-advance-decisions.test.ts` (including the appended `leave:` cases and
   the flipped denial assertions), `close-attempt-records.test.ts` and
   `phase-advance-replays.test.ts` pass on this worktree. Note the `leave:` tests live in the
   committed diff already — run them; a planned test that is wrong returns a mismatch.
6. `bun run hooks:typecheck` is clean.

## 3. Read-first list

- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `deleteBlueprintPhaseRecords`
  (~:723), `resolveCheckpointGate` call site (~:463), `advanceFromChecked`,
  `slotRetention`/`computePhaseSlots` imports already in file; `blueprintHandoffForRecord`
  imported from `./walk-receipt`; `sameBlueprintIdentity` already imported.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData` field names:
  `triage_problems`, `residue_acceptances` (keyed by problem_id), `hard_breaks`
  (`.phase`, `.dispatch`), `effort_failures` (`.phase`), `pending_verification_gates`
  (`FindingGate.phase`), `pending_verification_gate` (singular, `.phase`), `gate_runs`
  (`GateRun.phase`), `attempt_records` (`AttemptRecord.handoff_path`, `.dispatch_id`).
- `.claude/hooks/infrastructure/residue-triage.ts` — `blueprintHandoffForRecord` pattern.
- `.claude/workflow/scripts/advance-phase.ts` — the leave block at ~:923 (`currentSlot` loop).
- `.claude/hooks/posttool/posttool-core.ts` — the leave block at ~:475.
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile` (returns `{handoff, fullPath}`
  or null).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — `seedSweepItems`,
  `expectSweepItemsPresent/Gone`, the four `leave:` tests (the exact contract).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns (do not touch other paths):
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
- `.claude/workflow/scripts/advance-phase.ts`
- `.claude/hooks/posttool/posttool-core.ts`

New signature:
```ts
export function deleteBlueprintPhaseRecords(
  state: HookStateData,
  blueprint: string,
  phases: ParsedPhase[],
  nextPhaseName: string
): string[]
```
Return: deleted `skill_dispatches` keys (callers ignore the value today; keep the array
meaning the same). `ParsedPhase` is already imported in `hook-state-checkpoint.ts` (type
`ParsedPhase` from `./phase-actor`); `slotRetention` is exported from
`phase-actor.ts` — check its signature in that file.

Attribution for dispatch/attempt records must compare handoff blueprints with
`sameBlueprintIdentity` exactly as the current code does, require `handoff.mode === 'blueprint'`
and a `phase` string, then `walkSet.has(phase) && !keep.has(phase)`.

Prerequisite units: none (Wave 1). Shared test resource: none — each unit runs its own
bun test files. The test file `phase-advance-decisions.test.ts` is already committed on the
branch HEAD with the contract cases; do not edit any test.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or red returns a mismatch.
- Do not delete `preserveAttemptRecord` or its other call sites — open-phase preservation is
  a different contract (criterion 3/4 guards depend on it).
- Do not sweep `deferred_progressions`, `retired_signals`, `step_commits`,
  `checkpoint_outcomes`, `termination_records`, windows, lifecycle, or slot bookkeeping — the
  brief's class list is closed.
- Do not change `enterBlueprintChecked`'s record deletion — out of this unit's surface.
- Do not add caching to handoff reads — the plan records the bound; `parseHandoffFile` per
  record is the existing cost class.
- A signature/interface conflict or a needed shared-interface change is a mismatch to return,
  never a scope change: the exception is a revised brief from A.

## 6. Ordered steps

0. `bun install --frozen-lockfile --backend=copyfile` in this worktree (deps not installed).
1. Read `deleteBlueprintPhaseRecords` and its three call sites; read `slotRetention` and
   `ParsedPhase`/`computePhaseSlots` in `phase-actor.ts` for exact signatures.
2. Rewrite `deleteBlueprintPhaseRecords` per criteria 1–2 in
   `hook-state-checkpoint.ts`.
3. Update the three call sites in `advance-phase.ts` and `posttool-core.ts` (the
   `resolveCheckpointGate` call site is in `hook-state-checkpoint.ts` itself).
4. Run targeted tests (section 7); iterate to green.
5. `bun run hooks:typecheck`.
6. Commit only product-file changes (no tests) with a `fix(phase-leave-retention):` message.

Advisory size: 3 files, ~25 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts
bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts
bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts
bun run hooks:typecheck
```
Keep output only via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>:`
line.

## 8. Done-when, evidence and report

Every listed test file is green on this worktree and typecheck is clean; commit contains only
the three product files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
