# Brief: local-coverage-trigger

## What
Change the design-create-components local-business coverage trigger to: `business_scope` PLB or SAB, `industry` one of plumbing, hvac, electrical, roofing, and at least one page with pageType `SERVICE`. Apply it in the verifier (`scripts/verify-local-business-coverage.ts`), the contract row and sentence (`kit/contracts.md:110,123-124`), gap analysis step 3.7 (`subroutines/analysis/gap-analysis.md:170`), the writer-prep trigger in write-content (`subroutines/prep/extract-unit-specs.md:198`), and the four fixtures. Consumes from pagetype-forms: IA output where service pages carry pageType `SERVICE` and the homepage carries `CUSTOM`.

## Why
The check looks for `homepage` and `service-detail`, which the IA never writes, so it never runs and a missing client gallery or service-area grid ships unnoticed.

## Done-criteria
1. A PLB plumbing handoff whose pages use the IA forms (`CUSTOM` home, `SERVICE` service page) and whose gap table lacks a required component halts with `LOCAL_BUSINESS_COVERAGE_FAILED` naming it. The same handoff with every required component passes.
2. A handoff with no `SERVICE` page, a non-listed industry or a non-local scope does not trigger the check.
3. The verifier, the contract row and sentence, gap analysis and the write-content trigger all state the same one-condition page rule. No homepage or industry-detail condition remains.
4. Page entries in the handoff format are unchanged (`.claude/workflow/orchestrator/handoff-schema.md`).
