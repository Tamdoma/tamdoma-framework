# Plan: admission-reads-phase

Synthesis A, 2026-11-23. Proven-bug leaf (#859): a DONE log on disk admits the next slot while the saved phase has not advanced. Fix removes the second admission fact; the saved phase in `state.md` is the only one.

## Read-first

- `.claude/hooks/validation/validate-phase-sequence.ts` — `currentPhaseDoneLogPath` (line 304), the `requestedSlotIndex === expectedSlotIndex + 1` allow branch (line 669), `hasDoneLog` in `PhaseSlotPosition`/`validateSlotPosition` (564, 592, 705).
- `.claude/hooks/scripts/recheck-completion.ts` — `eligibility` (line 697) merging passed and phase-mismatch into 'completion already passed'; `matchFor`/`stepOf` phase-from-handoff pattern.
- `.claude/hooks/infrastructure/hook-state.ts` / `hook-state-core.ts` — `readHookState(bypassCache)`, `SkillDispatch` (`completed_at`, `completion_outcome`, `handoff_path`, `skill`), `specPath('orchestrator', '.hook-state.json')` is workspace-aware via `activeWorkspace()`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `blueprintHandoffPhase` (line 408, private) and `replayCommand` (line 1956) already exported through `hook-state.ts`.
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile` resolves `/.spec/...` repo-relative paths.
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` refuses `opened_at <= phase_entered_at` (the pre-entry refusal; stays).
- `.claude/hooks/tests/posttool-progression.test.ts` — existing cover for the pre-entry refusal (equal tick, null opened_at, stale phase).
- `.claude/hooks/tests/validate-phase-sequence.test.ts` — `phase-sequence-done-log` describe: DONE-log fixture helpers and the allow tests to delete; `workspace-state-scoping`/`repair-skill-admission` same-slot admits kept.
- `.claude/hooks/tests/parallel-with-phase-flow.test.ts` — backward (test 3) and blocked forward (tests 2, 4) admits kept.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — `seedOrphanRecord`, `runRecheck`, `selectorArgs`, `blueprintState` scaffolding for the eligibility test.
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — sole caller of `validatePhaseSequence`; message passes through `pushBlock` verbatim.
- `docs/reference-index.md` → `.claude/hooks/AREA.md` — `bun test` from repo root, one test file per module, spec sandbox preload.
- `learnings/LESSONS.md` — no matching lesson for this leaf.

## Needed interfaces

- `readHookState(true)` (bypass cache; the validator may run repeatedly in one process against mutating state).
- `blueprintHandoffPhase(record)` — export it from `hook-state-tracking.ts` (barrel `hook-state.ts` already re-exports the module; `matchFor` in recheck-completion duplicates this same rule). Alternatively replicate `handoff.phase`/`record.skill` resolution inline in the validator; exporting is the DRY pick.
- `parseHandoffFile` — only inside `blueprintHandoffPhase`; no new validator import of it when the helper is exported.
- `getSlotForPhaseIndex`, `computePhaseSlots` — already imported by the validator.

## Decisions

- **D1.** Delete `currentPhaseDoneLogPath`, `blueprintNamesEquivalent`, the `doneLogPath` computation, the `requestedSlotIndex === expectedSlotIndex + 1` DONE-log allow, the `hasDoneLog` field on `PhaseSlotPosition`/`validateSlotPosition`, and the `!hasDoneLog` guard around expected-slot required names. `contextFromHandoff`, `readLogFacts`, `resolveInRepo`, `path`, `ParsedHandoff` imports go with it.
- **D2.** Keep the adjacent-move `skippedPhases` allow (`currentPhaseName && skippedPhases.includes(currentPhaseName)`) and the recorded-skip forward path; they read the request's recorded skips, not on-disk log evidence. Note for review: brief says "recorded-skip dispatches are admitted as before"; this branch is unchanged.
- **D3.** `validateSlotPosition` always folds the expected slot's phases into `requiredNames`. A forward jump now needs the expected slot's phases in `skippedPhases` — the recorded skip itself, answering the design's open question: a recorded-skip forward jump did rely on `hasDoneLog`; it is rewritten to read the recorded skip (signpost 5a).
- **D4.** The refusal keeps `Skipped <n> phase(s); expected <openPhase>; uncovered: <names>` — `openPhase` is `phases[expectedNextIndex]?.name ?? phases[0]?.name`, the saved position's phase. It appends ` recheck with bun .claude/hooks/scripts/recheck-completion.ts --step <openPhase>` only when ≥1 open record exists for `openPhase`. `--step` names the phase's recheck: the CLI refuses listing exact-attempt selectors when several open records name the phase, and replays the single open record when one exists (over `replayCommand` only-exactly-one, one shape covers both; D5 in design's "smallest read" option).
- **D5.** `eligibility` splits the merged reason: `completion_outcome === 'passed'` keeps `'completion already passed'`; `phase !== null && phaseNow !== phase` returns `'phase ' + phase + ' is not current (' + phaseNow + ')'` (no quotes, matching the printed form `phase a1 is not current (a2)`).
- **D6.** In the test file: delete done-log tests 1, 7, 13, 14, 15, 16, 17 (the deleted branch's allow and freshness internals), update test 8's `skippedPhases` to cover the expected slot (`development-data-extraction`, `development-component-build`), update test 12's `skippedPhases` the same way keeping stale `wireframing`, rename the describe to `phase-sequence-admission`, add tests 18 (no open record) and 19 (open record).
- **D7.** Add one test in `phase-advance-replays.test.ts` beside the orphan-entry cases: unfinished record for `a1` under `blueprintState('test-adv-basic', 'a2', 1)` prints `phase a1 is not current (a2)`.

## File/criterion checklist

Wave 1 (2 units, disjoint paths, no shared fixture):

- **U1** `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts` (export `blueprintHandoffPhase`), `.claude/hooks/tests/validate-phase-sequence.test.ts` — criteria 1, 2, 4.
- **U2** `.claude/hooks/scripts/recheck-completion.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts` — criterion 3. No shared test resource; independent of U1.

Docs: one line — no agent or human doc affected. `.claude/docs/validation.md`, `invoke-contract.md`, `AREA.md` and the skills tree name neither the DONE-log admission nor `completion already passed`; `invoke-contract.md`'s recheck description stays accurate.

## Criterion proofs

Each new test ran through `akrogon run-check` at planning and failed on the missing behavior (planned red, never compared at synthesis). Kept logs cited as `check <label>: <exit> <path>`.

- **C1** (next-slot refused while saved phase unadvanced, DONE log on disk): test 18 `phase-sequence-admission > 18. Refusal names the open phase and no recheck without an open record` in `validate-phase-sequence.test.ts` writes the website workspace state at `development-data-extraction`, plants a matching done handoff + success log, and expects `allowed === false`. Real boundary: `validatePhaseSequence` admission decision. Before: allows on the DONE log (`Expected: false / Received: true`, log `check admission-refusal: 1 .../check-admission-refusal-1795470115821-2794745.log`). Same-slot, backward and recorded-skip admits stay proven by kept tests (`repair-skill-admission` 2–3, `parallel-with-phase-flow` 3, updated tests 8 and 10). Command: `bun test --timeout=30000 ./.claude/hooks/tests/validate-phase-sequence.test.ts`. Size: seconds. Rerun: any edit to the validator or this file.
- **C2** (refusal names open phase; recheck only with open record): tests 18 and 19. 19 seeds `skill_dispatches` with an unfinished `development-data-extraction` record (its handoff on disk) and expects `recheck-completion.ts` in the refusal; 18 removes the record and expects its absence. Same command and log as C1; both fail at `allowed` pre-change.
- **C3** (`recheck-completion` phase mismatch): test `recheck phase-mismatch: an unfinished record of a left phase prints "phase <x> is not current (<y>)"` in `phase-advance-replays.test.ts`; boundary is the script's stdout. Before: `recheck-completion: refused: completion already passed (step 'a1')` — misreports a mid-walk left-phase record as passed (log `check recheck-phase-mismatch: 1 .../check-recheck-phase-mismatch-1795470137739-2796958.log`). Command: `bun test --timeout=30000 ./.claude/hooks/tests/phase-advance-replays.test.ts`. Size: ~20 s. Rerun: any edit to `eligibility` or this file.
- **C4** (allow tests removed; no file names the identifiers): `! grep -rn "currentPhaseDoneLogPath\|hasDoneLog" .claude/ --include="*.ts"`. Before: 6 hits in the validator (log `check admission-grep: 1 .../check-admission-grep-1795470141876-2834335.log`). Deletion of tests 1, 7, 13–17 recorded by the `Test-Change` trailer on the test commit; "removed with their reason" lives in the commit trailer and `git diff`.

Condition check against done-criteria: D1/D2/D3 (DONE log never admits) → T18/T19 red without edit. D4 positive arm → T19 red without edit; negative arm (no recheck without record) is not constructible pre-change — the hint text does not exist yet — traced, not edited; the kept `!toContain` half fires only against a wrong unconditional append. D5 → T3 red without edit; its passed-branch arm is covered by existing `completion already passed` tests (`phase-advance-replays` ~2618, `lost-receipt-replay` 1076+). Pre-entry refusal: unchanged code path (`checkedProgression`), proven by `posttool-progression.test.ts` 162–183; no new case.

## Verification

Per criterion, exactly the commands above plus `bun run hooks:typecheck` for the source edits. No `merge_checks` additions; the brief names no whole-suite requirement.
