# Seat B leaf review

Evidence checked 2026-11-02. Draft paths below refer to the supplied `scratchpad/draft/recorded-plan-fit/` tree.

## L1: fair-share criterion 1 asserts removal before replacements run

`fair-share-candidates/brief.md`, criterion 1, requires the projected tally after opening seven replacement ideas to contain no URL on more than three sites. The dead URL itself still has seven saved carriers. This leaf opens ideas and does not apply swaps or rewrite saved dilutors.

Evidence: `dilutor-contract.ts:projectedDilutorTally` includes all saved URLs and adds pending candidate reservations. `dilutor-opener.ts:recordSwapIdeas` writes the cycle, not saved dilutors. A read-only invocation with seven saved dead-URL carriers and seven pending ideas with distinct new candidates returned old carriers=7 and new-URL maximum=1, with assertions passing.

Limit this criterion to new admissions staying within the cap while preserving the pre-existing carriers, or assign actual swap completion to a different criterion and owner. The current global assertion cannot pass within this leaf's ownership.

## L2: pending ideas are missing from the disjointness contract

`fair-share-candidates/design.md`, Leaf architecture, supplies only the run's ideas, eligibility and the projected tally to the selector. That is insufficient to keep a site's candidate lists disjoint when the site already holds a pending idea.

Evidence: `rebalance-dilutors.ts:main` skips a target already covered by `pendingIdeas`. `projectedDilutorTally` retains its candidate reservations only as URL-to-site sets. `maySiteTakeUrl` permits the same site to reuse a reserved URL. Thus pending A→U can coexist with a newly selected B→U on the same site. `recordSwapIdeas` appends the new idea alongside the old one. When their source pages overlap, `link-allocator.ts:applyDilutorSwaps` leaves the second old URL intact, as the earlier in-memory `[U, B]` reproduction established.

Give this leaf ownership of accounting for existing pending candidate lists before matching and extension. Pass those per-idea reservations to the selector or exclude their URLs from new same-site lists. A tally alone loses the information needed to enforce the locked disjointness rule.

## L3: required snapshot regeneration has no permitted producer path

`recorded-fit-pages/design.md`, Standing design, requires regenerating the pilot snapshot and its manifest through the producing command, while declaring “No model or outside call.” Its readiness has no grant.

Evidence: `run-satellite-live-replay.ts:recordTrialSnapshot` regenerates both the snapshot files and `manifest.json` by calling `runReplayPrefix`. That function launches the real network-research judgment session through `runSessionPhase`. `lib/satellite-trial.ts:restoreSnapshot` verifies file hashes, so changing the bound artifacts without updating the manifest also breaks the consumer.

Name a concrete deterministic re-freeze and manifest-regeneration route that preserves the recorded research, or change the recording scope and readiness to cover the actual producer. The current contract leaves the implementer choosing between its no-model restriction and its required regeneration operation. Standing-design's recorded-output rule requires this choice before implementation.

## L4: the handoff omits the required chain spine

The leaves deliver a chain: refreshed citations feed fit/facts production, whose artifacts feed the swap/rebalance openers. The draft issue index and designs name separate CLI proofs, but no spine command or stage table. No leaf criterion places its stage in that spine. The chart also names no spine.

Evidence: `build-pools.ts:main` produces citations, `dilutor-fit.ts:boundFitInput` consumes them, and `dilutor-opener.ts:loadSwapContext` consumes the resulting eligibility. `shapes.md`, Preflight and validation, requires a spine and stage table for such a chain and refuses stage-owning leaves without the spine criterion. `standing-design.md`, Standing design lines, requires that spine in the consumer suite within full verify.

Name the existing consumer-suite spine and assign its stages and criteria to these leaves. If proof machinery is missing, resolve its prerequisite ownership before handoff rather than leaving an implementing leaf to create it.
