# Sub-brief 1: phase-sequence skip coverage

Parent: `implementation/brief.md` — read it first; its sections 5 and 8 apply.

## 1. Goal

Plan D1 (types) + D2 (sequence rule): `skipped_phases` on handoff types, `skippedPhases` on `PhaseSequenceRequest`, coverage logic in `validate-phase-sequence.ts`, plumbing in `rules/phase-sequence.ts`.

## 2. Acceptance criteria

1. `HandoffObject` and `ParsedHandoff` carry `skipped_phases?: string[]`.
2. `PhaseSequenceRequest` carries `skippedPhases?: string[] | null`; `phaseRequest` in `rules/phase-sequence.ts` passes `handoff.skipped_phases` (array of strings) through.
3. When `requestedSlotIndex > expectedSlotIndex`: required set = all phases in slots `(expectedSlotIndex, requestedSlotIndex)` plus the expected slot's phases when the current phase has no DONE log. Any required phase absent from `skippedPhases` → BLOCK `phase-sequence` naming the uncovered phases. All covered → allow, message names the recorded skips.
4. Listed names outside the required set → WARN via `emit('WARN', 'phase-skip-record', ...)`, never a block.
5. The existing `requestedSlotIndex === expectedSlotIndex + 1` DONE-log branch is preserved; a current phase listed in `skippedPhases` also satisfies it (declined call phase case).
6. `current_phase_index` of -1 stays fail-closed: every slot up to the target is required.
7. Existing tests in `validate-phase-sequence.test.ts` stay green; new tests demonstrate red then green.

## 3. Read-first

- `issues/open/hook-ergonomics/phase-skip-record/plan.md` — D1, D2
- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateResolvedTarget` (~line 560), `validateSlotPosition` (~line 540), `currentPhaseDoneLogPath`, `PhaseSequenceRequest` (~line 60)
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — `phaseRequest`
- `.claude/hooks/infrastructure/phase-actor.ts` — `computePhaseSlots` (~line 476), `getSlotForPhaseIndex` (~line 509), `PhaseSlot`
- `.claude/hooks/types/contracts.ts` line 108 (`HandoffObject`), `.claude/hooks/types/index.ts` line 226 (`ParsedHandoff`)
- `.claude/hooks/tests/validate-phase-sequence.test.ts` — `phase-sequence-done-log` describe block is the fixture pattern to copy
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `types/contracts.ts`: `skipped_phases?: string[]` on `HandoffObject` (near `verified_inputs`).
- `types/index.ts`: `skipped_phases?: string[]` on `ParsedHandoff`.
- `validate-phase-sequence.ts`: `skippedPhases?: string[] | null` on `PhaseSequenceRequest`; rework `validateResolvedTarget`/`validateSlotPosition` per criterion 3–6. `validateSlotPosition` needs `skippedPhases` and `currentDoneLogPath` (or a boolean) added to `PhaseSlotPosition`.
- `rules/phase-sequence.ts`: `phaseRequest` adds `skippedPhases: Array.isArray(handoff.skipped_phases) ? handoff.skipped_phases.filter(s => typeof s === 'string') : null`.
- `validate-phase-sequence.test.ts`: new cases inside or beside `phase-sequence-done-log` using its `writeStateAtPhase`/`writeDoneHandoff`/`writeLog` helpers and `loadPhaseSequence()`.

## 5. Do-not, reasons and exceptions

- Do not change the no-record block path or its message shape beyond naming uncovered phases — existing tests assert `toContain('Skipped')`. Keep the `Skipped` word in the block message.
- Do not add state fields, modes, or workflow_state values — handoff-level record only.
- Do not touch handoff-schema validation — that is unit 2.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

Reasons restated: existing tests pin the block contract; the design forecloses new state; unit boundaries prevent double edits. The only exception path is a revised brief from B.

## 6. Ordered steps

1. Add `skipped_phases` to both type files. Run `bun run hooks:typecheck`.
2. Add new tests to `validate-phase-sequence.test.ts` (criteria 3–5): state at `development-data-extraction`, handoff request for `development-page-assembly` with `skippedPhases: ['development-foundation-verify']` → allowed; same request with `skippedPhases: []` or absent → blocked naming the uncovered phase; adjacent move with current phase in `skippedPhases` and no DONE log → allowed; stale name in `skippedPhases` → allowed with warn (assert allowed, warn is emitted via emit — assert `allowed === true`). Run the file, capture red.
3. Implement the coverage logic. Run the file, capture green.
4. Run the changed-test command from section 7.

Advisory size: about 4 source files + 1 test file, under 20 turns.

## 7. Commands

`AKROGON_BASE=aadfaff6fa93f95990818268c6caba8a0c3703ca bun run hooks:parity && bun run contracts:verify`

Red/green evidence: `bun test .claude/hooks/tests/validate-phase-sequence.test.ts`

## 8. Done-when, evidence and report

Done when criteria 1–7 verified with pasted red-then-green output and the changed-test command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
