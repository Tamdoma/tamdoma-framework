# Enum source

## Question
Q1 None material. The reporter's expected behaviour (enum equals `CANONICAL_PAGE_KINDS`) is the skill's own contract; no operator choice changes the outcome.

### Carries
None.

## Findings
(A 2026-09-22, better-than-training) `page-frontmatter.schema.json:23-37` lists 11 kinds; `content-weaver-contract.ts:8-23` lists 14; `post-weave.md:61` validates each page against the schema. Design note for the leaf: the drift guard is a test asserting the schema enum equals the exported constant, so the two cannot diverge silently again. Hand-editing the 3 values without the test would fix the case, not the class.

## Taken
Settled by intake, not by an operator answer (2026-09-22): enum = `CANONICAL_PAGE_KINDS`, equality pinned by a test. Foreclosed: generating the schema file from the constant at build time (adds a generator for one array).
