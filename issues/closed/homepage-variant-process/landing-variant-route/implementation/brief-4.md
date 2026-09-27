# Brief-4: handoff landing test and mandate-test repair

## 1. Goal

Prove `landing` passes the real handoff validator and repair the orphan subroutine references in the mandate test. Plan D14, D10. Criteria C6, C10 (test half).

## 2. Numbered acceptance criteria

1. New `.claude/hooks/tests/validate-handoff-schema-landing.test.ts` validates three `design-create-mockup` handoffs with `route: variant-planner` through the real `resolveEffectiveInputManifest` + `validateHandoffSchema` (live registry, no mocks): `landing: true` is valid, absent `landing` is valid, `landing: "yes"` is invalid with a boolean type error.
2. `.claude/hooks/tests/parallel-execution-mandate.test.ts` (ordered non-batch test near line 452-465) uses `prep/variant-planner` and `validation/visual-validation` in `handoffSubroutines` with the same assertions unchanged.
3. `bun test` on both files exits 0 (run with `./` prefix).

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` lines 1182-1210 (`resolveEffectiveInputManifest`), ~790-810 (boolean `validateManifestInput`), and the `validateHandoffSchema(handoff, invokedSkill?, context?)` signature
- `.claude/hooks/tests/validate-handoff-schema.test.ts` lines 59-130 (context pattern: `createHandoffValidationContext` + `resolvedEffectivePhases`) and one minimal valid-handoff case
- `.claude/hooks/tests/direct-variant-route.test.ts` (how a `design-create-mockup` + `variant-planner` direct handoff is shaped)
- `.claude/hooks/tests/parallel-execution-mandate.test.ts` lines 440-480
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Pattern to copy: the smallest existing `validateHandoffSchema` test case; keep the new handoffs mode `direct` with inputs `{master_handoff_path, client_direction, landing?}` plus the envelope outputs the validator requires. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- New file `validate-handoff-schema-landing.test.ts` (criterion 1). One edit in `parallel-execution-mandate.test.ts` (criterion 2).
- Effective manifest for route `variant-planner` comes from `prep/variant-planner.md` (brief-2 added `landing` there); required inputs are `master_handoff_path` + `client_direction`. Use an existing repo file for `master_handoff_path` if path validation requires existence.
- `bun test <path>` needs a `./` prefix or it runs zero tests green.

## 5. Do-not, reasons and exceptions

- Do not modify validator source (this leaf only proves the declared input validates). Exception: none.
- Do not weaken or reword the mandate-test assertions (criterion pins them). Exception: none.
- Do not mock the registry or validator (criterion requires the real path). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: reasons are the real-validator requirement and pinned assertions; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Read the validator signature + one minimal case, then write the new test with the three handoffs (criterion 1); show red first for the `"yes"` case message if the boolean error text differs, then pin the actual text.
2. Swap the two subroutine strings in the mandate test (criterion 2).
3. Run `bun test ./.claude/hooks/tests/validate-handoff-schema-landing.test.ts` and `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts` to green (criterion 3).
4. Run the section 7 command.
- Advisory size: about 2 files, under 8 turns.

## 7. Commands

Run from the worktree root with this base:

```bash
export AKROGON_BASE=e82caed8ab25b47f5f0ffed1c72ed1cf130934ce
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and the section 7 command exits 0. Paste both `bun test` outputs and the section 7 result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Revision R1 (2026-09-23, B direct repair)

Worker mismatch confirmed: `manifestInputsToValidate` only validates provided optional entries when `type === 'integer'` or `path_class` is set, so optional booleans skip `validateBooleanInput` and `landing: "yes"` passes. Locked criterion C6 requires rejection through the real validator. Authorized change (1 line in `.claude/hooks/validation/validate-handoff-schema.ts`): extend the filter to `input.type === 'integer' || input.type === 'boolean' || input.path_class !== undefined`. Narrow to booleans only; strings/objects stay as shipped. No test pins the lax boolean behavior and no fixture passes an optional boolean, so regression risk is bounded by `hooks:selftest`. B applies the edit directly per the 1-2 line repair rule and verifies with the worker's red test plus the full selftest.
