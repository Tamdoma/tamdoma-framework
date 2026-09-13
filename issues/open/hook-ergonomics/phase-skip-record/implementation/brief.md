# Implementation brief: phase-skip-record

## 1. Goal

Implement plan.md D1–D5: a `skipped_phases` record on the handoff envelope that (a) lets `validate-phase-sequence` transition over listed phases and (b) lets `validate-handoff-schema` treat declared-path inputs wired to skipped-phase outputs as absent by decision. Docs in `blueprint-call.md` and `handoff-schema.md`. No new workflow state.

## 2. Acceptance criteria

1. `skipped_phases` accepts an array of non-empty strings naming blueprint phases strictly before the handoff's `phase`; non-array/empty-string → `skipped-phases-invalid`; unknown name → `skipped-phase-unknown`; name not prior to target → `skipped-phase-not-prior`; present in direct mode → error.
2. `validatePhaseSequence` blocks a forward jump when any uncovered phase (intermediate slots, plus the current slot when it has no DONE log) is absent from `skippedPhases`; allows when all are covered; listed names outside the required set warn (`phase-skip-record`), never block. The adjacent-slot DONE-log rule is preserved and a current phase listed in `skippedPhases` also satisfies it.
3. With `skipped_phases` non-empty and the resolved phase declaring `inputs:`, a `type: path` input whose value template-matches the declared path for its key and is missing on disk is absent by decision: security checks only, exempt from `verified_inputs` listing. Without the record the same handoff fails with the existing non-existent-file error.
4. `blueprint-call.md` Drive Rule step 2 and Abort Rule record `skipped_phases` in the next handoff; `handoff-schema.md` documents the field, sequence effect, absent-by-decision, and the `verified_inputs` exemption.
5. `bun run hooks:verify` passes.

## 3. Read-first

- `issues/open/hook-ergonomics/phase-skip-record/plan.md` — decisions D1–D5
- `.claude/hooks/validation/validate-phase-sequence.ts` — `validateResolvedTarget`, `validateSlotPosition`, `currentPhaseDoneLogPath`, `PhaseSequenceRequest`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffSchema`, `resolveBlueprintPhase`, `validateRouteContracts`, `validateManifestInput`, `validateVerifiedInputs`
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — `phaseRequest`
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase`, `computePhaseSlots`, `getSlotForPhaseIndex`
- `.claude/hooks/types/contracts.ts` (`HandoffObject`), `.claude/hooks/types/index.ts` (`ParsedHandoff`)
- `.claude/hooks/tests/validate-phase-sequence.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/harness/state-fixtures.ts`
- `.claude/workflow/orchestrator/blueprint-call.md`, `.claude/workflow/orchestrator/handoff-schema.md`
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Two units, sequential:

- **Unit 1 (phase-sequence):** `types/contracts.ts` + `types/index.ts` add `skipped_phases?: string[]`; `validate-phase-sequence.ts` adds `skippedPhases?: string[] | null` to `PhaseSequenceRequest` and coverage logic in `validateResolvedTarget`/`validateSlotPosition`; `rules/phase-sequence.ts` `phaseRequest` passes `handoff.skipped_phases`; new tests in `validate-phase-sequence.test.ts`.
- **Unit 2 (schema + docs):** `validate-handoff-schema.ts` field validation, `validateRouteContracts` returns `{ entries, phase }`, absent-by-decision set + forward-path routing, `validateVerifiedInputs` gains optional `absentByDecision?: ReadonlySet<string>`; new tests in `validate-handoff-schema.test.ts`; doc edits.

Interfaces:

- `validateVerifiedInputs(h, manifest, errors, warnings, absentByDecision?: ReadonlySet<string>)` — optional param, existing callers unchanged.
- `validateRouteContracts(h, phaseContext, errors)` returns `{ entries: string[]; phase: ParsedPhase | null }` — single caller in `validateHandoffSchema`.
- Template match for absent-by-decision: normalize both paths, escape regex, each `[key]` segment → `[^/]+`, anchored.
- Error names: `skipped-phases-invalid`, `skipped-phase-unknown`, `skipped-phase-not-prior`; warn code `phase-skip-record`.

## 5. Do-not, reasons and exceptions

- Do not add workflow state, state.md fields, or a new mode — the locked design says handoff-level record only. Exception: none.
- Do not relax `verified_inputs` for anything but absent-by-decision keys, and do not relax array `items_type: path` items — no per-key declared path exists to match. Exception: none.
- Do not attribute missing inputs to a specific skipped phase — blueprint phases declare no outputs and `subroutines:` lists are dead syntax; recorded as a plan limitation. Exception: a revised brief from B.
- Do not touch `pending-log` surfaces — sibling leaf owns them. Exception: none.
- Do not change existing block behavior for skips without a record — existing tests 2–6 in `phase-sequence-done-log` must stay green. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: the design forecloses new workflow state; over-relaxing input checks would hide real missing-file defects; sibling-leaf boundaries prevent merge conflicts; the no-record block is the brief's own done-criterion. The only exception path is a revised brief from B.

## 6. Ordered steps

Unit 1 (about 4 files + test file, under 20 turns):

1. `types/contracts.ts`, `types/index.ts`: add `skipped_phases?: string[]` (criterion 1 surface).
2. Write failing tests in `validate-phase-sequence.test.ts` first: record-passes (adjacent current-phase skip, multi-slot skip), uncovered-intermediate block naming the missing phase, stale listed name warns (criterion 2). Red evidence required.
3. `validate-phase-sequence.ts` + `rules/phase-sequence.ts`: implement D2. Green evidence.

Unit 2 (about 3 files + test file + 2 docs, under 24 turns):

4. Write failing tests in `validate-handoff-schema.test.ts`: shape errors, `skipped-phase-unknown`, `skipped-phase-not-prior`, direct-mode error, absent-by-decision pass/fail pair, `verified_inputs` exemption (criteria 1, 3). Red evidence required.
5. `validate-handoff-schema.ts`: implement D1 + D3. Green evidence.
6. `blueprint-call.md` + `handoff-schema.md` edits (criterion 4).

## 7. Commands

`AKROGON_BASE=aadfaff6fa93f95990818268c6caba8a0c3703ca bun run hooks:parity && bun run contracts:verify`

Workers may also run the two owner test files directly for red/green evidence: `bun test .claude/hooks/tests/validate-phase-sequence.test.ts` and `bun test .claude/hooks/tests/validate-handoff-schema.test.ts`.

## 8. Done-when, evidence and report

Done when: all criteria verified, both owner test files green including new cases, `test_changed` command green, docs updated. Evidence: pasted red-then-green output for new tests and the changed-test command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
