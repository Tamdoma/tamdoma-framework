# Template family membership

## Question
Q1: Which record says which pages belong to a template family (composition pages[], writer page_type, or the plan), what key joins it to writer pages, and does every reader (extraction batching, extraction, assembly routes, coverage) use the same one?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- A D9; B C14-Q1 recommends composition pages[].
- Round 17 exchange (2026-10-06): A view slots/family-membership-A.md, B blind round slots/family-membership-B.md, merged slots/family-membership-merged.md (B rebuttal F1-F2 applied), rebuttal slots/family-membership-rebuttal-B.md. A,B recommend 1a composition pages[] plus custom and explicit SECONDARY lists through one shared resolver, 2a writer unit_id, 3a complete assignment check before dispatch.

## Taken
Operator 2026-10-06: Round 17 "1a | 2a | 3a".

Reason (operator, recommended options): the approved composition says which pages use a template, writer labels never move a page, and a missing or doubled page stops before anything is built.

- Authority (1a): approved template composition `pages[]` owns family membership. The planner hands the composer the complete member list (template-composition.md:184-220 example gains `pages[]`, contract contracts.md:167-173). Custom compositions and an explicit SECONDARY list complete the assignment. Missing composition never means SECONDARY. Writer `page_type` and IA pageType never decide membership.
- One shared resolver feeds every reader: extract-template-family.ts:72-76,526-579 (or its agent-extraction replacement), compute-content-batch-assignments.md:81-89,132-147, compute-batch-assignments.md:51, composition-validator.md:59-65,204-207, verify-composition-rules-fixtures.js:80-104, verify-composition-coverage.js:187-197,797-809,1008-1029, coverage.md:55,68-74, page-assembly.md:129-136,308-313, whole-skill-default.md:356-370 (reads writer `units[]`),550-557,896-897, composition-checks.js:170-182,410-421. Folder names and data files never add members. Section vocabulary is scoped to resolved members.
- Key (2a): writer `units[].unit_id` (slug), path and route from the writer manifest (write-content kit/contracts.md:65-68,368-375). Family job IDs stay distinct from page IDs.
- Check (3a): one complete assignment check at composition finalize, rerun on the consumed revision before extraction dispatch. Census is the approved intended page inventory, not written or complete files. Every expected unit resolves to one artifact and exactly one custom, family or SECONDARY assignment. Duplicates, two-family, custom-plus-family, empty families, unresolved files and route/output collisions fail and go to their producer. Outputs reconciled afterward.
- Navigation family routes (shared-data-prepass.md:156-164) stay a separate navigation source. Generated 404/thank-you/form-error keep their finalize producer. A writer-authored 404 needs an assignment.
- Done cases: Stopsol decoy stays custom; listed page with no writer page, unassigned page, expected unit with neither artifact nor assignment, two-family, custom/family, duplicate ID or route fail; explicit SECONDARY passes; a moved member's old family file neither renders nor counts as coverage.

Foreclosed: page_type membership; plan-owned membership with a pages[] copy (1b); route keys (2b); partial dispatch with deferred defects (3b).
