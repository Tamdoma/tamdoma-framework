# One issue or an epic, and what orders the work?

## Question
Grouping: one issue `workspace-state-parks` with three leaves (gate-on-skill-lane, empty-park-shape, resume-state-retention), or an epic with two issues (empty-park, retention) of two leaves each? Sequencing: block on hook-test-consolidation's `remaining-module-tests`, which folds `test-resume-state-contract.ts` (944 lines), and retention behind empty-park for the shared schema version?

### Carries
- Both legacy reports get one completion owner.
- hook-test-consolidation leaves are in plan.synthesis behind test-runner-and-prune.

## Findings
See ../slots/map-merged.md F6, F7 and ../slots/map-rebuttal-B.md.
- (A) One issue, three leaves, retention blocked by empty-park.
- (B) Epic with two issues: different failure mechanisms and independent acceptance; the shared schema version is a sequencing constraint, not a coupling.
- (both) Block on `remaining-module-tests` to avoid a rebase collision on the test file.

## Resolution
Operator 2026-09-12: "4a". One issue `workspace-state-parks` with three leaves: `resume-gate-skill-lane`, `empty-park-shape`, `resume-state-retention`. All three blocked by hook-test-consolidation `remaining-module-tests`; retention also blocked by empty-park-shape (shared schema bump). Reason: one destination, one schema owner. Foreclosed: epic with two issues (B's preference).
