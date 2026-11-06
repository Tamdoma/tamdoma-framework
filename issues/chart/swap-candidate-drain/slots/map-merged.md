# Merged map: swap-candidate-drain (#551)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (B,C,D)

- Stock: the URLs a network has withdrawn as dead. It has no home today: `dilutor-eligibility.json` is frozen and hash-bound (`assertFitCurrent`), and ledger `dilutor_refresh` ideas record `replace_url` with no reason. Liveness outcomes live in per-site audit results.
- Flows: liveness probe, then `predeploy-dilutor-swap.ts <network> <failed_url>` opens repair ideas; `rebalance-dilutors` opens healthy over-cap ideas; assembly swaps pages and `weave-manifest.json`; `verify-network` `applyDilutorResolutions` updates `dilutors.json` and marks ideas applied (B F4, C, D).
- Broken loop: eligibility never loses X. Draining X from pages and `dilutors.json` lowers its tally, so `maySiteTakeUrl` admits it again, and a later rebalance offers dead X back, a reinforcing ping-pong (D). `selectSwapCandidates` subtracts only the idea's own `replace_url`, its linked URLs and same-site pending candidates (B,C,D).
- (B A1) local proof: pages eligible for [X,A] and [X,B] group together on X alone; subtracting X before grouping gives two viable groups.

## Q1. What records a withdrawal? (differ)

- O1 drain every `replace_url` (rejected by B,C,D: over-drains healthy rebalance pools).
- O2 (B pick) an explicit network-level withdrawal record written from predeploy's `failed_url`, kept even when allocation fails or no idea is written (B D5); legacy entries reconstructed only from archived URL-level audit evidence (B Q6).
- O3 (C pick) a reason field on the `dilutor_refresh` idea predeploy writes; dead set = marked `replace_url`s over all cycles and outcomes plus the current `failed_url`. Cost: `ledger.schema.json` closes `dilutor_refresh` properties (D); legacy unmarked ideas.
- O4 (D pick) derive from existing records: per site, every URL that site replaced or rejected; network-wide, a `replace_url` with fewer than 3 untouched carriers in `dilutors.json` (predeploy opens ideas on every citing site; rebalance always keeps 3 keepers). No schema change; repairs legacy networks. (B,C) inferring provenance from kind, cycle names or outcomes can misclassify.

## Q2. Where is it subtracted? (agree)

- (B,C,D pick) once in `loadSwapContext` `eligibleByKey`, before `groupCitingPages` and `selectSwapCandidates`; the frozen fit file is untouched.
- (B D2) the two callers' post-selection `admitDilutorUrls` loops are redundant (the selector already reserves offers and nobody reads the tally after); delete them.
- (C) exhaustion halts lose the split between "fit too narrow" and "URLs withdrawn".

## Q3. Existing networks with tainted open ideas (agree on reconcile, differ on depth)

- (B,C,D) filtering new ideas only fails 7a: `coveredCitingSlugs` skips slugs a pending idea covers.
- (B O7, D F3a) treat a pending idea whose candidates hold a withdrawn URL as uncovered and unreserved, and rewrite it in the locked write; changed candidates invalidate old choice files through `isValidChoiceFile`. (C O4b) scrub dead URLs; an idea scrubbed to empty has an unsettled fate.
- (D F3a, B Q3) silent wrong output: on a partially assembled idea, `resolveDilutorEntry` (update-units.ts) and `updateFindings` (verify-network.ts) treat a page as swapped when `replace_url` is absent, even if the chosen `dilutor_url` is not on the page, so an idea can be marked applied while dead links stay. D: require the chosen URL present too. (B) applied dead choices on open sites need page-based repair coverage. (C) page repair out of scope.

## Q4. dilutors.json (agree)

- (B,C) verify already synchronizes it; no second writer in assembly. (D Pitfall 2) predeploy finds citing pages from bodies, rebalance from `dilutors.json`; they diverge until verify commits.

## Q5. Withdrawal lifetime (B,C)

- Network-wide and permanent for the network; transient 503s cannot return (C cost); (B Q8) whether `unverified` or `challenge` outcomes withdraw.

## Where slots differ

- Q1 record (B new record, C idea field, D derived). Q3 depth (D/B fix the applied-while-absent predicate; C out of scope).
