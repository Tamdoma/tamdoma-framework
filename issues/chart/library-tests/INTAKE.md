# Intake: library-tests

## Scope

The `*.test.ts` files directly under `.claude/skills/_shared/libraries/` that no `package.json` script runs (11 of 16 on 2026-11-12, among them `satellite-review-records.test.ts`) run at merge, through the existing `test:audit-satellite-network` script that `framework:verify:core` runs.

## Provenance

- Operator: 2026-11-12, door pane t3k, answer to the needs sheet (issues/chart/form-delivery/forks/signposts.md, "N4 late item ... review-records fork review-facts Q4")

## Source: operator 2026-11-12

Needs-sheet row, verbatim: "N4 late item, 2026-11-12, pending (A, review-records fork review-facts Q4): add `.claude/skills/_shared/libraries/satellite-review-records.test.ts` and the other `*.test.ts` files directly under `.claude/skills/_shared/libraries/` that no `package.json` script runs (11 of 16 on 2026-11-12) to the existing `test:audit-satellite-network` script, which `framework:verify:core` runs at merge. A change to what blocks. Holds no chart; a yes becomes new intake."

A recommended yes ("Tests nobody runs go stale and stop catching anything"). Operator, 2026-11-12, door pane t3k, verbatim: "optionals - your recommendations".
