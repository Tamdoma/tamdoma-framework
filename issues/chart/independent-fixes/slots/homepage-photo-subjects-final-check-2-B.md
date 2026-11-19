# Final check 2 B: homepage-photo-subjects (#715)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 ([c2] item 2 affected sites, trap narrowed but still open). A site is "affected" by any update cycle, not only one that changes its photos (`test-audit-satellite-network/subroutines/phases/rendered-review-prep.md:49`). On a deployed network that converged before this leaf, a cycle that swaps a dead dilutor on one site of the group now halts `PHOTO_REPAIR_REQUIRED` and asks for a new home photo before the swap can ship. INTAKE #715 says several earlier networks converged, so this will happen. Prep already records per site whether its photos carry from a passed review (`photo-carry.json`, `review_only`, `:50`). One mechanical option: verify halts on a group only when it contains an affected site whose home photos are new or changed since its last passed review. That fact has one right answer, so a script may decide it.
- X2 ([c2] item 2, halt text). When a group mixes affected and unaffected sites, only the affected sites can be changed in this cycle. The halt must name those sites as the ones to change, and the others as context.

No defect in the scope, invariants and record items.
