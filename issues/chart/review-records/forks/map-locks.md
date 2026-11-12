# Map locks

## Question

Q1. #611: restore the `assignment` finding kind, or rewrite the stale tests to the P1-only contract?
Q2. #610: what does the gate log stamp count?
Q3. #589 direction: does the rendered-review envelope keep following handoff output fallbacks, or get one owner?
Q4. #615 direction: does STATUS derive the account itself, or reuse the approval's derivation?

### Carries

Signposts 3a, 4a, 7a (forks/signposts.md). slots/map-merged.md "Agreed at the map".

## Findings

All four slots agreed at the opening map (slots/map-merged.md, 2026-11-12, HEAD 07d7438ba6). Evidence per item there, with slot tags.

## Taken

A's picks, 2026-11-12, under full autopilot; consensus of A, B, C and D at the map. Not operator words.

- Q1: rewrite the tests. Drop `p2` from the base fixture so the freshness and round-trip tests run against the current record, and delete the tests of the removed `assignment` / `profile` path. Reason: dcf95e7bf8 removed the kind on purpose and no producer emits it (signpost 3a: a test that encodes a removed contract changes with the fix). Rejected: restoring `assignment` (revives a dead repair path, and the `p2` failures would stay).
- Q2: the stamp's `repairs` is `envelope.repairs.length`, the array the envelope holds; `result: DONE` stays. Reason: one counted thing (signpost 7a). Rejected: dropping the count (the operator reads the log); changing `result` (alters what the completion hook sees and breaks the repair loop, B,D; would be an N4 item).
- Q3: one owner. The writer no longer follows handoff output fallbacks for this gate, and every reader imports the one path function. How the phase close finds it is fork review-facts Q1. Rejected: requiring `report_dir` in the handoff (agreement by configuration, the cause of #589).
- Q4: reuse the approval's derivation, never a copy. Which entry point is fork review-facts Q3. Rejected: a STATUS-local allocation (the simulation is order-dependent, so a copy drifts).
