# Sub-brief 2: DONE-log escape in phase-sequence validator

## 1. Goal

Plan D2 + D3: `validatePhaseSequence` accepts the immediate next slot once a DONE log exists for the current phase, so the orchestrator advances without hand-editing state. No PostToolUse dependency.

## 2. Acceptance criteria

1. In `validateResolvedTarget` (`.claude/hooks/validation/validate-phase-sequence.ts`), when `requestedSlotIndex === expectedSlotIndex + 1` (the case currently blocked as "Skipped 1 phase(s)"), the transition is allowed iff a DONE log exists for the current phase. Skips of 2+ slots stay blocked; same-slot and backward moves are unchanged.
2. DONE log definition: scan `specPath('orchestrator', 'handoffs')` for `*.json` files whose parsed handoff has `phase === state.phase` and a blueprint name equivalent to the active blueprint (`blueprintNamesEquivalent`); DONE means `outputs.log_path` resolves via `resolveInRepo`, exists, is non-empty, and its frontmatter `status:` is `success` or `partial`. `status: failed` and missing/empty logs do not count. The check is existential — one DONE handoff suffices.
3. The hook stays read-only: it does not write `state.md` or `.hook-state.json`.
4. When the escape allows the transition, emit `emit('INFO', 'phase-sequence-done-log', ...)` naming the phase and the log path used as evidence.
5. New `.claude/hooks/tests/test-phase-sequence-done-log.ts`: fixture workspace state at phase N plus a handoff JSON for phase N whose `log_path` points at a log with `status: success` → `validatePhaseSequence` for phase N+1 returns `allowed: true`; delete the log (or set `status: failed`) → same call returns `allowed: false`. Uses `TAMDOMA_STATE_PATH` + `createTempProjectRoot` like `test-parallel-with-phase-flow.ts`.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/batch-model/run-trace-and-advance/plan.md` (D2, D3, open limitation)
- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateResolvedTarget`, `validateSlotPosition`, `blueprintNamesEquivalent`, `findStateFile`
- `.claude/hooks/infrastructure/paths.ts` — `specPath`, `resolveInRepo`
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`, `isFrontmatterError`
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile` (reuse for handoff JSON parsing)
- `.claude/hooks/tests/test-parallel-with-phase-flow.ts` — fixture pattern to copy
- `.claude/hooks/tests/harness/temp-project-root.ts`, `harness/asserts.ts`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- Edit: `.claude/hooks/validation/validate-phase-sequence.ts` — add a `currentPhaseDoneLogPath(state, phases)` helper (scan handoffs, return first DONE log path or null) and use it inside `validateSlotPosition`'s caller `validateResolvedTarget` for the +1 case.
- New: `.claude/hooks/tests/test-phase-sequence-done-log.ts`
- Interfaces: `specPath('orchestrator','handoffs')`, `resolveInRepo`, `extractFrontmatter`, `parseHandoffFile`, `emit`.

## 5. Do-not

- Do not require ALL phase handoffs to be DONE — existential check only (retried batches create new handoff files; the open limitation is recorded in plan.md).
- Do not write state from the validator.
- Do not change slot computation or cohort logic.
- Do not edit `package.json` or `checksums.json` — B owns those.
- Do not commit anything under `issues/`.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B. Restated: scope and interfaces are fixed unless B revises this brief.

## 6. Ordered steps

1. Write `test-phase-sequence-done-log.ts` first (red): fixture blueprint phases, state at phase N, handoff + DONE log, assert +1 allowed; remove log, assert blocked.
2. Implement the helper and the +1 escape in `validate-phase-sequence.ts` (green).
3. Run the new test and the changed-test command.

Advisory: ~2 files, under 20 turns.

## 7. Commands

`bun .claude/hooks/tests/test-phase-sequence-done-log.ts`
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc`

## 8. Done-when, evidence and report

All criteria verified with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
