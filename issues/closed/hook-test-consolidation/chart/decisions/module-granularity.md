# What does "one test file per source module" mean?

## Question
Is the unit one hook source file (`validation/validate-handoff-schema.ts` gets `tests/test-validate-handoff-schema.ts`) or one feature area (handoff-schema, browser, satellite)?

### Carries
- Lock: handoff-contract-slim merges first.
- Seed Scope: "one test file per module under test, shared harness only".

## Findings
- hooks has ~24 validation/*.ts, ~40 infrastructure/*.ts, 17 enforcement/rules/*.ts (A).
- Per-file mapping makes the owner findable by name and removes the "touch 20 files per contract change" pain; area buckets recreate drift (both).
- Cost: ~80 files, each with one owner (A).

## Resolution
Operator 2026-09-12: `1a`. One test file per hook source file, named after it. Reason: the owner is findable by name and the "one contract change touches 20 files" pain disappears. Foreclosed: per-area buckets.
