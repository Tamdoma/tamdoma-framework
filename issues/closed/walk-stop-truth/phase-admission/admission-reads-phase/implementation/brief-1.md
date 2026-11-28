# Brief 1: validate-phase-sequence admission refactor

## 1. Goal

Delete the DONE-log admission fact from `validate-phase-sequence.ts`. Admission reads only the saved phase in `state.md`; the refusal names the open phase and adds its recheck command only when an open dispatch record exists for it. Plan decisions D1, D2, D3, D4.

## 2. Numbered acceptance criteria

1. `validatePhaseSequence` returns `allowed: false` for a next-slot dispatch while the saved phase has not advanced, even with a DONE handoff + DONE log on disk (existing tests 18, 19 in `validate-phase-sequence.test.ts` prove this; they are red now, must turn green).
2. That refusal names the open phase (`Skipped <n> phase(s); expected <openPhase>; uncovered: <names>`) and appends ` recheck with bun .claude/hooks/scripts/recheck-completion.ts --step <openPhase>` only when ≥1 open record for `openPhase` exists in `skill_dispatches` (test 19); with no open record it carries no `recheck-completion.ts` (test 18).
3. No file names `currentPhaseDoneLogPath` or `hasDoneLog` (grep over `.claude/**/*.ts` empty).
4. Same-slot, backward and recorded-skip dispatches admitted as before (kept tests stay green).
5. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/hooks/validation/validate-phase-sequence.ts` — the whole file; `currentPhaseDoneLogPath` (line ~304), `blueprintNamesEquivalent`, `PhaseSlotPosition.hasDoneLog` (line ~564), the `!hasDoneLog` guard in `validateSlotPosition` (~592), the `doneLogPath` computation and DONE-log allow branch in `validateResolvedTarget` (~667-690).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `blueprintHandoffPhase` (line ~408, private function: `handoff_path === ''` → null, else `parseHandoffFile(...)`?.handoff, returns `handoff.phase` when mode blueprint and phase is a string) and `replayCommand` (line ~1956, already exported).
- `.claude/hooks/infrastructure/hook-state.ts` — barrel; check it re-exports `hook-state-tracking` and exports `readHookState`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch` fields `completed_at?`, `completion_outcome?: 'passed'|'blocked'`, `skill`, `handoff_path`; `readHookState(bypassCache)` at line ~870.
- `.claude/hooks/tests/validate-phase-sequence.test.ts` — describe `phase-sequence-admission`, tests 18/19, `writeOpenDispatchRecord` helper showing the record shape (handoff_path `/.spec/...`, window_key `.spec/...`, `opened_at` set, no `completed_at`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts` (export only). Test file `.claude/hooks/tests/validate-phase-sequence.test.ts` is NOT owned — a planned test that stays red after correct code is a mismatch return to A.

Changes:

1. Export `blueprintHandoffPhase` from `hook-state-tracking.ts` (add `export`; it is reachable through `../infrastructure/hook-state` if the barrel re-exports the module — verify, else import from the tracking file directly).
2. In `validate-phase-sequence.ts`: delete `currentPhaseDoneLogPath`, `blueprintNamesEquivalent`, the `doneLogPath` computation (`const doneLogPath = requestedSlotIndex > expectedSlotIndex ? currentPhaseDoneLogPath(state, phases) : null;`), the `requestedSlotIndex === expectedSlotIndex + 1` DONE-log allow branch, `hasDoneLog` from `PhaseSlotPosition` and `validateSlotPosition`, and the `!hasDoneLog` conditional around adding the expected slot's phase names to `requiredNames` (it becomes unconditional). Remove now-unused imports (`contextFromHandoff`, `readLogFacts`, `resolveInRepo`, `path`, `ParsedHandoff` — verify each before deleting).
3. In `validateSlotPosition`'s blocked branch, after computing `uncovered`, append the recheck hint when open records exist for the open phase:

```ts
const openPhase = expectedName || 'unknown';
const openRecords = Object.values(readHookState(true).skill_dispatches ?? {})
  .filter((record) => blueprintHandoffPhase(record) === openPhase
    && (record.completed_at === undefined || record.completion_outcome !== 'passed'));
const recheckHint = openRecords.length > 0
  ? ` recheck with bun .claude/hooks/scripts/recheck-completion.ts --step ${openPhase}`
  : '';
```

Then `message: '[tamdoma][BLOCK][phase-sequence] Skipped ' + skippedCount + ' phase(s); expected ' + (expectedName || 'first phase') + '; uncovered: ' + uncovered.join(', ') + recheckHint` — keep the existing template literal form if simpler; the text `Skipped`, `expected`, `uncovered:` and `recheck-completion.ts` are what tests assert. Also pass `recheckHint` context into the `emit` extras only if the existing emit stays sensible — do not change emit shape beyond adding nothing required.

Read `readHookState` and `blueprintHandoffPhase` from `../infrastructure/hook-state` (confirm `blueprintHandoffPhase` resolves through the barrel; if not, import it from `'../infrastructure/hook-state-tracking'` directly).

4. Keep the adjacent-move `skippedPhases` early-allow block unchanged (it reads the request's recorded skips).

Chunks that must land first: none. Shared test resource: none. Worker worktree created at commit `3d9c21ff5a` (A fills at wave start).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: planned tests are A's; a red or wrong one returns a mismatch with evidence.
- Do NOT keep or rename `hasDoneLog`/`currentPhaseDoneLogPath`: criterion 4 requires zero occurrences.
- Do NOT touch `checkedProgression` in `posttool-core.ts` (the pre-entry refusal stays there).
- Do NOT change the `'Skipped'`/`'uncovered'` wording tests assert, the emit codes, or the adjacent-move skip allow.
- Never run `git stash` — worktrees share one stash. Set work aside as a WIP commit, then `git reset --soft 3d9c21ff5a` and make the unit's one returned commit before returning.
- Mismatch rule: a conflicting requirement, interface or scale fact returns to A as a mismatch naming the smallest brief correction; never widen scope silently.

Reasons restated: test files are locked to A; criterion 4 is grep-counted; the pre-entry refusal lives in posttool not this validator; message text is assertion-bound; stash is cross-worktree shared. Exception to every exclusion: a revised brief from A.

## 6. Ordered steps

1. `cd` worktree; `bun install --frozen-lockfile --backend=copyfile` (setup; ~1 s, packages land in the worktree).
2. Read the validator; apply changes 2–3 above; export `blueprintHandoffPhase`.
3. `bun run hooks:typecheck` — clean.
4. `bun test --timeout=30000 ./.claude/hooks/tests/validate-phase-sequence.test.ts` — tests 18, 19 turn green; every kept test stays green. If a kept test goes red or a new test stays red, return a mismatch with the output.
5. Commit only your chunk, return the commit id.

Advisory size: 2 files, under 25 turns.

## 7. Commands

- `bun run hooks:typecheck`
- `bun test --timeout=30000 ./.claude/hooks/tests/validate-phase-sequence.test.ts`
- `! grep -rn "currentPhaseDoneLogPath\|hasDoneLog" .claude/ --include="*.ts"`

A runs criterion proof and `checks` separately; run only these.

## 8. Done-when, evidence and report

Tests 18/19 and all kept tests in the file green; typecheck clean; grep empty; one commit containing only the two source files. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
