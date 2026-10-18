# Plan: phase-reconcile

Debate off (`debate: "no"`): synthesized directly from `brief.md` + `design.md`, verified against the live worktree. Brief/design agree; no conflicts to note. No "Open for the plan" questions exist in the design. No env names are declared (`env_names: []`), and `akrogon status` prints no `Missing:` lines, so no operator blockers.

## Read first

1. `.claude/workflow/scripts/advance-phase.ts` — CLI conventions (USAGE, `withLeaseLock(withProgression(...))`, exit codes, `blueprintPhaseRecords`, plain-close branch ~:753).
2. `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `withProgression`, `enterBlueprintChecked`, `armManualCheckpointGate(ForPhase)`, `applyPendingCheckpointToStateContent`, `missingEntryTimeStop` (:678), `resolveGateTransition` mismatch message, `advanceFromChecked`.
3. `.claude/hooks/infrastructure/phase-actor.ts` — `parseEffectivePhases`, `computePhaseSlots`/`getSlotForPhaseIndex`, `parseWorkspaceStateSnapshot`, `isDispatchableSnapshotPhase` tuple check.
4. `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState.phaseIndex` (:37), `CohortTracker.slotIndex` (:267), `HookStateData`.
5. `.claude/hooks/validation/validate-phase-sequence.ts` — `getCurrentPhaseIndex` silent remap (:183-193), `validateResolvedTarget`.
6. `.claude/hooks/validation/validate-progression-tuple.ts` — tuple-guard message naming checked writers (:84-97).
7. `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` slot check (:374-397) and `emitCheckedProgression` 'refused' emit (:489).
8. `.claude/hooks/tests/phase-advance-decisions.test.ts` — fixture/seam conventions (`writeState`, `seedRecord`, `setHookField`, `runDecide`, `runEnter`); reconcile cases land here.
9. `.claude/hooks/tests/phase-advance-replays.test.ts` — spawned CLI harness (`runScript`, `childEnv`); CLI case lands here.
10. `.claude/hooks/tests/manual-gate-entry.test.ts` — manual-checkpoint arming case conventions.
11. `.claude/workflow/orchestrator/startup.md` — Resume Gate step 4/6 (resume guidance the leaf owns).
12. `.claude/workspaces/website/blueprints/local-business-website.md` — shipped blueprint for the #240 case (`development-page-assembly-finalize` at effective index 36, no extensions selected).
13. `learnings/LESSONS.md` — relevant: 2026-09-13 leaf artifacts go to the authoritative checkout (done); 2026-10-07 checksum regeneration after final hook-tree edit, including tests (last step of the last unit).

## Live-reference inventory (design's "map every live reference by name" check)

Fields carrying a phase index or entry-time binding:

- `state.md` frontmatter: `phase`, `current_phase_index`, `phase_entered_at`.
- `checkpoint_gate.phaseIndex`, `checkpoint_gate.phase_entered_at` (skip guard binds it to the live entry).
- `cohort_tracker.slotIndex` (resolved against `computePhaseSlots`; `phases`/`completed` are name lists).

History, never rewritten (design, criterion 2): `checkpoint_outcomes` keys embed `blueprint:phaseIndex:phase:phaseEnteredAt` (hook-state-checkpoint.ts:402). `step_commits` keys embed `phase:blueprint:phase:enteredAt`. `attempt_records`, `gate_runs`, `pending_verification_gates`, `effort_failures`, `deferred_progressions`, `triage_problems`, `hard_breaks`, `skill_dispatches` are keyed by name/log/dispatch, not index.

## Decisions

- **D1: `reconcileChecked` in `hook-state-checkpoint.ts`.** New exported progression callback `reconcileChecked(state, snapshot, content): ProgressionOutcome<ReconcilePhaseResult>` beside `enterBlueprintChecked`, exported through `hook-state.ts`. `ReconcilePhaseResult = { status: 'realigned'; changes: string[]; freshEntry: boolean; armed: string | null } | { status: 'noop' } | { status: 'refused'; message: string } | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>`. All refusal checks run before any state.md write or hook-state mutation, so a refusal writes nothing anywhere.
- **D2: Resolution rules.** Refuse when `mode !== 'blueprint'`, the effective resolution is `unavailable`/`invalid-selection`, `snapshot.phase` is not a usable name, the saved name is absent from the effective sequence (message lists the saved name and candidate phase names), or it matches more than once (same candidates message, noting the name is ambiguous). No nearest-index guessing.
- **D3: One `withProgression` write.** `current_phase_index` becomes the saved name's index. When `phase_entered_at` is finite it is kept; when absent/non-finite a fresh `phase_entered_at` is written (Date.now()), with no backdating. `phase` is unchanged (same name by construction).
- **D4: Live reference remap in the same callback, each by its own name.**
  - `checkpoint_gate`: resolve `gate.phase` uniquely in the sequence, set `gate.phaseIndex` to it, and set `gate.phase_entered_at` to the effective entry time (the live one, or the fresh one when fresh entry fired). A gate name not uniquely resolvable refuses the whole operation.
  - `cohort_tracker`: remap `slotIndex` to the slot whose `phases` cover all tracker phase names. When no slot covers them (phase deleted from the blueprint), drop the tracker: its completion marks are meaningless against a sequence that no longer holds that cohort.
  - Manual checkpoint arming: when the saved phase is `skill: manual` + `checkpoint: true` and no live gate names it, arm via `armManualCheckpointGateForPhase(state, blueprint, phase, newIdx, enteredAt)` and fold `applyPendingCheckpointToStateContent` into the deferred write.
- **D5: Fresh-entry record rule.** When `phase_entered_at` is absent (fresh entry), refuse while a blueprint-mode dispatch record for the saved phase is unfinished (`completed_at === undefined`), naming each key. Completed records survive untouched — unlike `enterBlueprintChecked`, records are never deleted.
- **D6: Refusal sensors name the operation.**
  - `missingEntryTimeStop` (:678): the script named becomes `.claude/workflow/scripts/reconcile-phase.ts`.
  - `resolveGateTransition` mismatch message: append "run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase".
  - `advance-phase.ts` `decide()`: when `phases[snapshot.currentPhaseIndex]?.name !== snapshot.phase`, refuse `phase ${args.from} is not current: saved phase "${snapshot.phase}" sits at a different index in the effective blueprint; run .claude/workflow/scripts/reconcile-phase.ts` (checked before the slot-fallback branches, after `advanceFromChecked`).
  - `validate-phase-sequence.ts`: a stale tuple (`state.phase` set, `current_phase_index` numeric, `phases[index]?.name !== state.phase`) blocks dispatch with a `[tamdoma][BLOCK][phase-sequence]` message naming `reconcile-phase.ts`. This replaces the `getCurrentPhaseIndex` silent remap, which the design's "rejected: reconcile on every read" removes — the remap is exactly a reconcile-on-read, and dispatch is criterion 7's sensor.
  - `posttool-core.ts` 'refused' emit: when `snapshot.phase !== phases[snapshot.currentPhaseIndex]?.name` in that path, append the reconcile pointer to the INFO message.
  - `validate-progression-tuple.ts`: its message and comment claim the tuple fields are "owned by advance-phase.ts and enter-blueprint.ts"; add `reconcile-phase.ts` so the guard names all three checked writers.
- **D7: Plain close counts this entry only.** In `decide()`'s plain branch (`!needsGate && !needsManifest`), `completed`/`unfinished` filters gain `entry.record.opened_at > enteredAt` for the completion count; the failure veto stays over all live records (matches the manifest path, where `checkManifestRule` admission is entry-scoped but vetoes scan all records).
- **D8: CLI `reconcile-phase.ts`.** No arguments: it realigns the walk's own saved phase. `usage: reconcile-phase.ts` (any argument exits 2). Runs `withLeaseLock(null, () => withProgression(reconcileChecked))`; prints `reconcile-phase: <changes>` on realigned, `reconcile-phase: already consistent` on noop, `reconcile-phase: refused: <message>` exit 1.
- **D9: Tests land in `phase-advance-decisions.test.ts`** (in-process `runReconcile` seam = `withLeaseLock(withProgression(reconcileChecked))`), `phase-advance-replays.test.ts` (one spawned CLI pair), `validate-phase-sequence.test.ts` (stale-tuple block), `manual-gate-entry.test.ts` is consulted for arming conventions but C5's case lives in decisions with `resolveCheckpointGate` for the approve step.
- **D10: Resume guidance.** `startup.md` Resume Gate: step 4 gains "a finite `phase_entered_at` is present"; step 6 names `bun .claude/workflow/scripts/reconcile-phase.ts` as the repair for a stale or unentered tuple.
- **Open limitation (preserved):** a saved phase renamed in the blueprint refuses by design (D2); the operator re-enters via `enter-blueprint.ts --at` after declaring it in `entry_phases`, or the brief's `walk-resume` siblings address renames later. Not a blocker: criterion 3 is exactly this refusal.
- **Re-run trigger note:** `framework:verify:cheap` runs `hooks:selftest`-free subset only; full selftest runs in `framework:verify` at merge. `generate:checksums` (if it exists in package.json — verify at implementation; else `bun .claude/hooks/scripts/generate-checksums.ts`) must follow the final hook-tree edit per lesson 2026-10-07.

## Implementation notes

- 2026-10-17 check.repair: enforce the saved tuple before every posttool progression category (design's stale-tuple refusal), and clear the current cohort's completion marks on fresh entry (brief criterion 4's requirement that pre-entry completions do not count).

## Interfaces

- `bun .claude/workflow/scripts/reconcile-phase.ts` — exit 0 realigned/noop, exit 1 refused, exit 2 usage.
- `reconcileChecked(state: HookStateData, snapshot: WorkspaceStateSnapshot, content: string): ProgressionOutcome<ReconcilePhaseResult>` — exported from `hook-state.ts` (and its type).
- No new message formats: refusal strings follow `advance-phase.ts`'s `refuse(...)` shape; emits use existing codes.

## File / criterion checklist

### Wave 1

**U1 — Reconcile core + close-path fixes** (prerequisite for all others)
- Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/workflow/scripts/reconcile-phase.ts`, `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/tests/phase-advance-decisions.test.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`.
- Work: D1-D5, D7, D8; decisions-test cases for criteria 1-6 and 8, replay-test CLI pair for usage/realine.
- Criteria: 1, 2, 3, 4, 5 (arming half), 6, 7 (advance-phase + missing-entry-time parts), 8.

### Wave 2 (needs U1 landed: shares `phase-advance-decisions.test.ts` and the reconcile name the messages reference)

**U2 — Stale-tuple sensors**
- Owns: `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/hooks/validation/validate-progression-tuple.ts`, `.claude/hooks/posttool/posttool-core.ts`, `hook-state-checkpoint.ts`'s two message sites only (line-level edits inside a U1 file — keep disjoint from U1's regions: `missingEntryTimeStop` and the `resolveGateTransition` message line), `.claude/hooks/tests/validate-phase-sequence.test.ts`, `.claude/hooks/tests/posttool-progression.test.ts`.
- Work: D6 remainder; tests assert the named operation and unchanged state.
- Criteria: 7.
- Note: the `missingEntryTimeStop` + gate-mismatch message edits land in U1 to keep single-file ownership inside one unit — folding them into U1 is preferred; U2 then owns only `validate-phase-sequence.ts`, `validate-progression-tuple.ts`, `posttool-core.ts`, `validate-phase-sequence.test.ts`, `posttool-progression.test.ts`. Simpler: fold D6's hook-state-checkpoint edits into U1; U2 keeps the rest.

**U3 — Resume docs**
- Owns: `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/invoke-contract.md` (one line: `reconcile-phase.ts` joins the checked writers named at :182).
- Work: D10.
- Criteria: none directly (supports 1, 7 discoverability).

U2 and U3 share no paths and need nothing from each other → same wave, after U1. Serial risk: U2's files are disjoint from U1's.

> Correction applied while writing: fold all `hook-state-checkpoint.ts` edits (D4, D6's two message sites, D3 write) into **U1**; U2 owns only `validate-phase-sequence.ts`, `validate-progression-tuple.ts`, `posttool-core.ts`, `validate-phase-sequence.test.ts`, `posttool-progression.test.ts`. Final unit list:
>
> | Unit | Owned paths | Wave | Shared resources | Depends on |
> |------|-------------|------|------------------|------------|
> | U1 core reconcile | `hook-state-checkpoint.ts`, `hook-state.ts`, `reconcile-phase.ts`, `advance-phase.ts`, `phase-advance-decisions.test.ts`, `phase-advance-replays.test.ts` | 1 | spec-sandbox temp root per file (per-test, standard) | — |
> | U2 sensors | `validate-phase-sequence.ts`, `validate-progression-tuple.ts`, `posttool-core.ts`, `validate-phase-sequence.test.ts`, `posttool-progression.test.ts` | 2 | — | U1 (reconcile name referenced by messages; decisions test file) |
> | U3 resume docs | `startup.md`, `invoke-contract.md` | 2 | — | U1 (names the CLI it documents) |

Two waves: [U1] → [U2, U3].

## Verification map (criterion → observation)

| # | Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|-----------|------------------------|---------|------|---------------|
| 1 | Stale index realigned, entry kept, close works | decisions test: seed `local-business-website` workspace state with `development-page-assembly-finalize` at an old index + entry time; `runReconcile()` → index moves to the name's position, `phase_entered_at` unchanged; seed a completed record opened after entry; `runDecide({from})` → `advanced` | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` | minutes | any edit to U1 files |
| 2 | Gate, tracker, tuple each point at their own phase; outcomes kept | decisions test: seed gate (`phaseIndex: old`) + tracker (`slotIndex: old`) + one `checkpoint_outcomes` entry; reconcile; assert gate.index/track.slotIndex remapped, outcome key byte-identical | same file | seconds | U1 edits |
| 3 | Absent/ambiguous name refused, nothing written | decisions tests: (a) `phase: ghost` → `refused`, message contains `ghost` and candidate names, `state.md`/hook-state byte-identical; (b) blueprint fixture with a duplicate phase name → `refused` | same file | seconds | U1 edits |
| 4 | Fresh entry, old records don't count | decisions test: no `phase_entered_at`; seed a completed record opened before reconcile + gate run + acceptance before it; reconcile → new `phase_entered_at`; `runDecide` refuses (no record opened after entry); then a record opened after → `advanced`. Also unfinished-record refusal names the key | same file | seconds | U1 edits |
| 5 | Manual checkpoint armed, approve advances | decisions test: save a `skill: manual, checkpoint: true` phase with no gate; reconcile → gate armed for that phase/index/entry; `resolveCheckpointGate({action:'approve'})` → `resolved` with advancement | same file | seconds | U1 edits |
| 6 | Dispatch records survive | fold into C1/C4 assertions: `skill_dispatches` identical before/after reconcile | same file | seconds | U1 edits |
| 7 | Refusals name the operation | decisions test: `runDecide` on stale tuple → refused message contains `reconcile-phase`; hook-state missing-entry-time path (`runEnter`/`runDecide` on no-entry state) → message contains `reconcile-phase`; `validate-phase-sequence.test.ts` case: stale tuple handoff → `allowed: false`, message contains `reconcile-phase`; `posttool-progression.test.ts` case: stale-tuple completion emit text contains `reconcile-phase` | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/validate-phase-sequence.test.ts ./.claude/hooks/tests/posttool-progression.test.ts` | seconds | U1/U2 edits |
| 8 | Consistent walk unchanged | decisions test: aligned tuple + matching gate → `noop`, both files byte-identical | decisions file | seconds | U1 edits |
| — | CLI boundary | replays test: `reconcile-phase.ts junk` → exit 2 usage; seeded stale state → exit 0 with realigned index; rerun → `already consistent` | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` | seconds | U1 edits |
| — | Leaf-level | `bun run framework:verify:cheap` (installed `checks.cheap` covers contracts/typecheck/lint; selftest delta is covered by the named test files above; full `framework:verify` runs at merge via `merge_covers: cheap` + merge_checks verify) | `akrogon run-check --name cheap -- ...` | minutes | end of each unit |

Red evidence (recorded at plan.synthesis, tests committed first):

- `check decisions: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-decisions-1792263541510-3381714.log` — 15 new tests red: 13 reconcile cases fail `TypeError: reconcileChecked is not a function` (`hook-state` has no such export yet), the missing-entry-time case fails on `Expected to contain: "reconcile-phase" Received: "...run .claude/workflow/scripts/enter-blueprint.ts to re-enter the blueprint"`, the stale-tuple gate-approve case fails on `Expected to contain: "reconcile-phase" Received: "Checkpoint gate test-adv-basic:3:a3 does not match current effective phase..."`. 54 existing pass.
- `check replays: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-replays-1792263550065-3382106.log` — 2 new tests red: spawned `reconcile-phase.ts` exits 1 (file absent) where exit 2/0 expected; `advance-phase --from a2` refuses "phase a2 is not current: current phase is a2" without `reconcile-phase`. 7 existing pass.
- `check seqguard: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-seqguard-1792263562692-3398906.log` — 2 new tests red: stale-tuple dispatch `allowed: true` (silent remap) where `allowed: false` + `reconcile-phase` expected; posttool stale-completion emit lacks `reconcile-phase`. 25 existing pass.

## Doc checklist

- `.claude/workflow/orchestrator/startup.md` — Resume Gate steps 4, 6 (U3).
- `.claude/workflow/orchestrator/invoke-contract.md` — checked-writers line at :182 gains `reconcile-phase.ts` (U3).
- `.claude/hooks/validation/validate-progression-tuple.ts` — in-file header + message list the third writer (U2).
- `.claude/hooks/tests/posttool-progression.test.ts` — header comment's "enter-blueprint message" becomes "reconcile-phase message" (U2).
- No other agent or human doc affected (checked `.claude/docs/`, `commands.md` does not enumerate lifecycle scripts).

## Test-first commit

Before any product code, commit new/changed tests on this branch: decisions-test `runReconcile` seam + criterion cases, replays CLI pair, validate-phase-sequence stale case, posttool-progression emit case. `runReconcile` requires `reconcileChecked` lazily inside the test body so the file's existing cases still run and only new tests go red on module resolution. `phase-advance-decisions.test.ts` gains cases → the commit adding them carries a `Test-Change` trailer per the trailer rule.
