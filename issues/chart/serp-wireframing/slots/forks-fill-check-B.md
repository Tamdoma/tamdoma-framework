# Slot B fill check

1. **K12:** A service with no separate page, including one marked `never_page`, can still be offered. Treating it as `not_offered` can ban a real service and contradict client facts. `issues/open/ia-revamp/business-facts-records/brief.md`, What defines `never_page` as a page-selection exception. Repair: derive `not_offered` only from an explicit client-fact determination; absence of a page is not evidence of non-offering.

2. **K10:** `rewrite --units` cannot add a page absent from the manifest and assignments. `.claude/skills/_shared/scripts/batch-lane.ts`, `selectUnits` rejects unmatched IDs; `reconcile` is the existing addition mechanism. Repair: reconcile the new unit into the manifest and assignments before dispatching it, then use the existing batch path.

3. **K1/K2:** A thin-read worker fails, yet finalize requires its card to assemble the facts-only page brief after the operator accepts the failure. Acceptance proves coverage, not that a failed worker wrote a usable card. See `issues/chart/serp-wireframing/forks/stops-locks-trust.md`, Proofs P-R1 and `issues/chart/serp-wireframing/forks/wireframe-unit.md`, Final-shape fill K1–K2. Repair: have prep write the facts-only card from the page plan and records before dispatch, and prove the accepted-failure path can finalize that card.
