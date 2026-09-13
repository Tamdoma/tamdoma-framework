# Brief: coverage-basis-verdict

## What
Every verify verdict states what it actually looked at.

## Why
Report detector-rendition-blindness. Detectors report PASS after inspecting a subset (one rendition, one route) and the verdict shape has no field for that.

## Done-criteria
1. The verdict contract in `.claude/workflow/orchestrator/verification.md:32-37`, the test-verify report contract and `.claude/docs/validation.md` require a `coverage_basis` field naming what was inspected (routes, renditions, sample vs census).
2. Every test-verify subroutine that emits a verdict fills `coverage_basis`; a verdict without it is rejected by the report validation used in test-verify.
3. A fixture verdict lacking the field fails validation; one carrying it passes.
