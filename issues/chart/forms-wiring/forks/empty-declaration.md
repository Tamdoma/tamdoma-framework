# Empty declaration

## Question
Q1: When a site has no form entries, what does forms-declaration write?
- No file, and forms.yaml and offers.yaml become conditional declared outputs (A,B).
- Always write `forms: []` so the declared output exists (C).

### Carries
- `forms-declaration.md:55`: "Do not create forms.yaml" when there are no entries. C's option reverses this line.

## Findings
- `forms-declaration.md:21-25` declares forms.yaml and offers.yaml unconditionally, `:55` writes nothing with no entries, and `:79` leaves offers untouched without offer_slug. Handoff parity and deliverable verification then fail (C).
- Conditional outputs need every reader of the declared outputs to accept an absent file for a no-forms site, proven by running the real parity and completion checks in tests (B,C).
- Always writing keeps the readers unchanged, and every no-forms site carries an empty file (A).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Always write forms.yaml (B R1 withdraws route scoping, A). A fresh empty run writes `forms: []`. A run on an existing document keeps its declarations. offers.yaml stays an output of the offer route only, with no conditional-output syntax (A,B).
2. A missing collection block fails. An explicit empty block passes with zero provider requests (B).
3. The wiring proof's empty case changes with it: the producer instruction (`run-formspark-build-wiring-proof.ts:1151`) and the absent-file assertion (`:1626`) move to the selected behavior, keeping the zero-request assertion (`:1634`) (B R1).
4. Rejected: route variants per operation (B withdrew it, more moving parts), optional outputs everywhere (A,B: real missing deliverables would pass).
