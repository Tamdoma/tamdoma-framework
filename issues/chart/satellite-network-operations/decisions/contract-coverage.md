# How are non-adjacent phase dependencies caught?

## Question
Report phase-contract-coverage: blueprint contract rows pair adjacent phases only, so deploy's dependency on the anonymizer's hash and dist had no row and three blockers shipped.

### Carries
Leaf hash-and-baseline (row plus test) or a separate tool leaf.

## Findings
(A) Add the anonymize -> deploy row and a producer-side contract test that runs the anonymizer's treeHash against a real fixture. Fixes the instance with existing machinery. (B) Build a tool that derives the dependency graph from what skills read and write and diffs it against declared rows. Fixes the class; a hand-maintained row set misses the next skipped-phase pair.

## Resolution
Operator 2026-09-13: "5a". Add the anonymize -> deploy row and a producer-side contract test. Foreclosed: a derived dependency-graph tool.
