# Intake shape

## Question
Required product fields, or a guided intake?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- (B,C) [map-merged](../slots/map-merged.md)

## Taken
2026-10-18, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md). B's rebuttal: no disagreement, B withdrew the stored `unknown` state ([rebuttal](../slots/forks-rebuttal-B.md)).

1. Shape: each existing per-product record gains a `purchase_facts` frontmatter block with `sale_quantity`, `storage_handling` and `bundle_fulfilment`. Each is known (value plus source) or `not_applicable` (with reason). Intake asks guided questions to fill them. No second catalog (A,B).
2. Unknown: an absent fact is unknown, never not applicable. A single item is a known quantity of one. Shelf-stable does not prove "no handling" (A,B).
3. Census: every product page the run authors or revises, from the inventory prep already iterates, not the 2-3 samples (A,B).
4. Sensors:
   1. Prep is the admission point. A product in scope with an absent fact or no record stops that product's writing, naming product, fact and question (A,B).
   2. Prep carries the block and its record reference into the unit spec. One shared validator checks that the spec matches the record (B).
   3. The existing website copy-review lane checks that each known fact reaches visible copy before METADATA, judged by meaning, not wording (B).
5. Existing stores: no backfill. The procedure documents a source-first update through the existing selected-page rewrite. Face Med repair is separate work (A,B).
6. Proof machinery: no runner on main carries a product record through prep, writer and copy review (B rebuttal P1-P3). A prerequisite leaf adds an ecommerce case to the existing client-voice-spine capture scripts.
7. Rejected: three always-required values (forces filler), conditional fields only (a wrong flag skips collection), guided questions with no record (nothing downstream can check), a checkpoint refusal at info-gathering (prep sees the real census), a stored `unknown` state (B withdrew it).
