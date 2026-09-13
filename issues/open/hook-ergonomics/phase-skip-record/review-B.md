# Review B: phase-skip-record

Base: aadfaff6fa93f95990818268c6caba8a0c3703ca
Reviewed head: 18994dc28 (branch `phase-skip-record`, code-only, no `issues/` files)

## Scope checked

Diff vs plan D1–D5 and brief criteria 1–5: types, `validate-phase-sequence.ts`, `rules/phase-sequence.ts`, `validate-handoff-schema.ts`, both owner test files, `blueprint-call.md`, `handoff-schema.md`. No `AREA.md` in the diff.

## Verification evidence

- `bun test .claude/hooks/tests/validate-phase-sequence.test.ts` → 14 pass / 0 fail (run post-implementation).
- `bun test .claude/hooks/tests/validate-handoff-schema.test.ts` → 261 pass / 0 fail.
- `bun run hooks:verify` → exit 0 (typecheck, selftest, parity, libraries, mojibake, image-prop-wiring).
- Red evidence recorded in worker reports: 5 + 7 new cases failing before implementation.

## Findings

### N1 (Nit) — Adjacent-move skip checks only `state.phase` membership

`validateResolvedTarget` allows the adjacent move when `state.phase` alone is in `skippedPhases`, while the multi-slot path requires every expected-slot phase. For a parallel cohort current slot, listing one phase name satisfies the adjacent move. This mirrors the existing DONE-log rule's phase-name granularity (one log covers the slot), so it is consistent rather than wrong; the asymmetry is worth noting only because a cohort slot skipped via record needs one name adjacent but all names multi-slot. No repair requested.

## Criteria check

1. Schema accepts `skipped_phases`; sequence hook transitions over listed phases; declared-path inputs missing on disk pass as absent by decision — verified by tests 8–12 (sequence) and the 13 schema cases including the pass/fail pair and `verified_inputs` exemption.
2. `blueprint-call.md` documents the record in Drive Rule step 2 and Abort Rule; no workflow state added — confirmed in diff.
3. Skip without record blocks (existing tests 2–6 + new test 9), with record passes; `hooks:verify` exit 0.

Tests assert behavior and error names, not prose wording. No mocks of the unit under test; fixtures are real temp project roots.

## Verdict

ready
