# Plan: phase-aware-acceptance

## Decisions

D1. The fix lives entirely inside `.claude/hooks/infrastructure/residue-triage.ts` (design's locked pick 1a). `DispositionFreshness` gains one optional field `currentSlotPhases: ReadonlySet<string>`: the phase-name set of the current execution slot. `residueDisposition` applies the existing entry-time void (`fresh.phaseEnteredAt !== acceptance.entered_at`) only when `fresh.currentSlotPhases === undefined || fresh.currentSlotPhases.has(problem.phase)`. Artifact, bindings-sha and bindings-live checks below it run unchanged in every entry.

D2. `readResidueFreshness` fills `currentSlotPhases` from the `readEffectivePhaseSnapshot()` read it already makes, using the returned `resolution` and the existing `computePhaseSlots`/`getSlotForPhaseIndex` helpers imported from `./phase-actor`. The set is produced only when all of: `phase.kind === 'snapshot'`; `phase.resolution.status === 'resolved'`; `snapshot.currentPhaseIndex !== null`; `phases[snapshot.currentPhaseIndex]?.name === snapshot.phase`; and `getSlotForPhaseIndex(slots, snapshot.currentPhaseIndex)` is non-null — the set is then `new Set(slot.phases.map((phase) => phase.name))`. Every other state (missing state, non-blueprint mode, unreadable blueprint, invalid selection, null index, absent slot, stale index/name tuple) leaves the field absent, never an empty set (locked slot-identity pick; brief criterion 6).

D3. Literal-`fresh` callers keep today's semantics. `advance-phase.ts` (`pendingRefusals`, `triageRefusals`, `acceptedCoverageUnits`, `recordExcusedByAcceptance`, `recordExcusedByProof`, `supersededWindows`, `dispatchClear`/`dispatchBreakBlocking`, the close loops at 662/669/725) passes `{ phaseEnteredAt }` with no set and so keeps the time-only void while it judges only the closing phase's problems. No call-site edit needed anywhere: every live-surface consumer (`verification-gate-failure.ts` both loops, `skill-completion.ts` gate-excuse, `effort-evidence-reconcile.ts`/`reconcileBlocked`, `userprompt-controls.ts`/`deliverableRefusal` → `deliverable-verification.ts`/`openDeliverableProblems`, `validate-photo-intake.ts`, `validate-video-intake.ts`, `record-residue-acceptance.ts --print-report`) already flows through `readResidueFreshness()` and inherits the set by signature.

D4. Design's `Open for the plan:` items resolved: the skill-completion gate-excuse read wants the same verdict — it re-checks this dispatch's own produced findings and an acceptance current for this entry stays an excuse inside and across entries (findings' phases carry no gate-run consequence); checkpoint approval (`openDeliverableProblems`) inherits the phase-aware verdict unchanged — its phase/skill/dispatch filters mean only the closing phase's deliverable problems reach the disposition call; no reader relies on a cross-phase void (the only callers needing the old behavior pass literals, per D3).

D5. Doc edit: `.claude/workflow/orchestrator/residue-triage.md` — reword the line "In a blueprint phase with a known entry time, an acceptance without an entry stamp does not excuse a finding." to state the new scope plainly: an acceptance is scoped to its entry's phase slot; entry-time voids apply when re-entering the accepted phase or its cohort slot. One sentence; no other doc names the entry-time rule (`advance-phase.ts` message text is foreclosed by the design).

D6. Tests: one new file `.claude/hooks/tests/phase-aware-residue.test.ts` beside the residue suites (design's standing design). Fixture pattern follows `phase-advance-decisions.test.ts` (TEMP_ROOT + `setRepoRootOverride`, `global` workspace package with `manifest.yaml`, blueprint frontmatter fixtures, seeded `state.md`/`.hook-state.json`, in-process `decide()` under `withLeaseLock(withProgression)`) plus `check-residue-acceptance.test.ts` for the spawned `record-residue-acceptance.ts` CLI child. New fixture blueprint `test-pr-ab` (phases `a`,`b`) and `test-pr-cohort` (`c1` parallel-with `c2`, then `after`). Every entry time is a fixed literal (1000/2000) so `Date.now()` stamps can never collide.

D7. Wave/unit structure: one unit, serial-solo. Tests are committed on the leaf branch before the product edit (standing order for this leaf).

## Read-first

- `.claude/hooks/infrastructure/residue-triage.ts` — `DispositionFreshness`, `readResidueFreshness`, `residueDisposition`, `problemBlocking`/`readBlockingProblems`, `attemptEvidenceClear`/`hardBreakReplaced` pass-throughs.
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot`, `WorkspaceStateSnapshot`, `EffectivePhasesResult`, `computePhaseSlots`, `getSlotForPhaseIndex`, `PhaseSlot`.
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — the Skill rule the criterion-1 bug hits (both the pending-findings and orphan-problem loops).
- `.claude/workflow/scripts/advance-phase.ts` — literal-`fresh` callers that must keep the time-only rule.
- `.claude/workflow/scripts/record-residue-acceptance.ts` — `--print-report` via `problemBlocking`.
- `.claude/hooks/tests/phase-advance-decisions.test.ts`, `.claude/hooks/tests/residue-disposition-branches.test.ts`, `.claude/workflow/scripts/check-residue-acceptance.test.ts` — fixture and CLI-spawn patterns.
- `.claude/workflow/orchestrator/residue-triage.md` — the one doc naming the entry-time rule.

## Interfaces

```ts
// residue-triage.ts
export interface DispositionFreshness {
  phaseEnteredAt: number | null;
  currentSlotPhases?: ReadonlySet<string>;
}
```
Callers' signatures unchanged: `residueDisposition(state, problemId, fresh?)`, `problemBlocking(state, problem, fresh?)`, `readBlockingProblems(state, fresh?)`, `attemptEvidenceClear`, `hardBreakReplaced`, `openDeliverableProblems` all take `DispositionFreshness` by reference.

## File/criterion checklist

| Criterion | Proof (observation) | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Gate rule admits `other-skill` in phase B after the real CLI accept at A and real `decide` advance; red pre-fix | `bun test ./.claude/hooks/tests/phase-aware-residue.test.ts` test "accepted checker problem in phase A does not block Skill dispatch in phase B" | seconds | any edit to `residue-triage.ts`, `verification-gate-failure.ts`, `advance-phase.ts`, `record-residue-acceptance.ts` |
| 2 | Disposition `void` + rule blocks on re-entry of A at a new `phase_entered_at` | same file, "re-entry into the accepted phase voids the acceptance again" | seconds | same |
| 3 | Rule blocks naming `g1` for an unaccepted A problem while the walk is in B | same file, "an unaccepted checker problem from phase A still blocks Skill dispatch in phase B" | seconds | same |
| 4 | Overwriting `bound.txt` flips the accepted A problem to `void` and the rule blocks in B | same file, "an accepted phase-A problem whose bound artifact changed still blocks in phase B" | seconds | same |
| 5 | c2 acceptance admitted while snapshot names c1 (same entry), `void` after slot re-entry | same file, "cohort slot: an acceptance on c2 admits while the snapshot names c1, then voids on re-entry" | seconds | same |
| 6 | Disposition `void` under each underivable-slot shape (direct mode, missing index, stale index/name) | same file, describe "underivable slot keeps the time-only void" (3 tests) | seconds | same |
| 7 | `--print-report` stdout lists the open control, not the accepted A problem, in B | same file, "record-residue-acceptance --print-report no longer lists the accepted phase-A problem in B" | seconds | same |

Each command is the repo's configured runner (`bun test` via `toolkits: typescript: bun:test`) on an existing boundary; the test file is the only new input, added by this leaf. Red-first run (pre-fix): `check phase-aware-residue-red: 1` — 7 pass / 2 fail; the two fails are criteria 1 and 7 for exactly the missing behavior (log: `implementation/check-phase-aware-residue-red-1792570812206-2277131.log`).

## Waves

- Wave 1 (serial-solo — the run's only unit):
  - Owns: `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/hooks/tests/phase-aware-residue.test.ts`, `.claude/workflow/orchestrator/residue-triage.md`, plus this leaf's `implementation/report.md`.
  - Steps: commit the test file first (red: criteria 1 and 7; run `akrogon run-check --name phase-aware-residue -- bun test ./.claude/hooks/tests/phase-aware-residue.test.ts`), then the `residueDisposition`/`readResidueFreshness` edit, then the doc line, then re-run the same command green and record the diff in `implementation/report.md`.
  - Shared test resource: none beyond the per-file temp root the test creates; no dependency on other units.

## Verification

- Per-criterion: the file-level command in the table (all 9 tests green).
- Regression: the sibling residue suites pinned by the design stay green: `bun test ./.claude/hooks/tests/residue-disposition-branches.test.ts ./.claude/hooks/tests/residue-verdicts.test.ts ./.claude/hooks/tests/residue-triage.test.ts ./.claude/hooks/tests/effort-failures.test.ts` — run file-scoped, each file run solo if the shared-process ordering race appears (lesson 2026-09-26).
- `bun run hooks:typecheck` for the new optional field and the `phase-actor` import additions.

## Doc checklist

- `.claude/workflow/orchestrator/residue-triage.md` — one-line scope reword per D5. No agent doc, no other human doc names the entry-time rule.

## Lessons applied

- `bun test` hidden dirs need the `./` prefix (2026-09-13 / 2026-10-03); ad-hoc multi-file test runs have a CLAUDE_PROJECT_DIR env race — run the new file solo (2026-10-17).
- `bun test` never runs exit handlers: cleanup in `afterAll` (2026-10-15); env/cwd pinned fixtures need `setRepoRootOverride`, not ambient env juggling (2026-10-10).
- Leaf worktree needs `bun install` before any check (done: 2026-10-21 run under the configured `setup` lock).
- CLI-child writes then in-process reads: `invalidateCache()` after the spawned acceptance (2026-10-28 stale-cache class).
- Leaf artifacts go to the registered checkout's `issues/` tree, not the worktree (2026-09-13).
