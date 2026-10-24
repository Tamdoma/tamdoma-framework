# Split: merged notes (A, B)

## Options

- **O1 three standalone issues, one leaf each, no `blocked-by`.** (A,B) Each fixes an independently reproducible failure over existing artifact contracts. #369's guard is tested with an edited fixture and needs nothing #362 or #368 adds; shared files (`verify-network.ts`) do not order #362 and #368.
- O2 merge all three: rejected (A,B), mixes a cycle-lifecycle change with two narrow fixes.
- O3 epic with ordered children: rejected (A,B), a shared incident is not an output dependency.
- O4 order #369 before the body repairs: rejected (A,B), release caution, not a code dependency.

## Leaves

- #362 `satellite-predeploy-dilutor-swap`: opener, typed baseline, membership, append-on-repeat, real-order one-page swap reaching `applied`, multi-site case keeping untouched sites through first deploy. (A,B)
- #368 `satellite-verify-body-h1`: `checkPage` calls `findBodyH1s`, `ITEM_KIND` maps `body_h1` to `paragraphs`, renderer halt names that route; an old body yields a repair and the repaired body passes. (A,B)
- #369 `satellite-photo-keep-guard`: `keep` refuses when an inline-placed page's body hash differs from the recorded hash, naming pages and `done --placements`, with no refreshed hash on refusal; unchanged bodies still pass. (A,B)

## Where A and B differ

- B Q2/R3: a release check should own the combined scenario (an h1 repair and a dilutor swap both make `keep` refuse, and `done --placements` recovers).
- A: no separate check. The guard compares the recorded hash with the current body and does not know the cause, so #369's changed-body criterion covers an h1 removal, a link swap or any other edit. Adding a combined integration check would be machinery for a property one case already proves.

## Pitfalls

- R1 shared files mistaken for dependencies: each leaf owns its behavior and tests. (A,B)
- R2 #362 called done because an opener writes a cycle: the real-order criterion. (A,B)
