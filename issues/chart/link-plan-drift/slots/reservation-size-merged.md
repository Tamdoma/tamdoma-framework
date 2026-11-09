# reservation-size: merged notes (A, B) 2026-11-08

Sources: slots/reservation-size-A.md, slots/reservation-size-B.md.

## Options

- Re-share mutable pending ideas with the new ones (A,B). Keep the two-pass selector and multi-candidate lists. Pending `dilutor_refresh` ideas without a currently valid choice (judged by resolveDilutorEntry/isValidChoiceFile after withdrawal subtraction, not file existence, B) join the selector as ideas instead of permanent exclusions; the projected tally is rebuilt from saved carriers plus fixed and unaffected pending reservations, omitting only the mutable ideas (B D3, A pitfall 1). Pass 1 guarantees one candidate per idea, pass 2 shares leftovers. Changed lists are replaced and new groups appended together under the locked ledger in the shared opener path used by predeploy swaps and rebalance; exhaustion commits no partial reassignment (B D4). Reservation size = the resulting fair share. Cost: earlier ideas can lose alternatives, never their pass-1 guarantee; no valid choice is re-judged (A,B).
- Valid choices fixed (A,B), including a valid null (B). If a fixed list blocks the new idea, halt naming that pending idea with the existing content-review/choice/finalize lane as remedy (B D2).
- One candidate only, or a fixed bound (rejected A,B): removes the judge's alternatives (eligibility reads titles, the choice reads paragraphs, B); any constant exhausts a small pool; fair-share-candidates rejected a bound.
- Overlapping same-site pools, or reserve only the eventual pick (rejected A,B): same-site double choice half-applied; cap overrun.
- Re-share valid choices too, or shrink them (rejected A,B): invalidates paid choices under today's exact-list validity.
- Widen fit or force a full cycle between withdrawals (rejected B): #573 had positive eligibility.

## Evidence

- dilutor-opener.ts selectSwapCandidates/passOneMatching: pending same-site URLs excluded before matching (A,B).
- dilutor-contract.ts projectedDilutorTally counts pending candidate_urls as carriers per site; cap 3; carrier reuse free (A,B).
- update-units.ts isValidChoiceFile/resolveDilutorEntry: exact ordered list, identity, group membership, body validity (A,B).
- dilutor-choice.md: one candidate fitting every source or null; finalize-network.ts NO_REPLACEMENT_CHOSEN; repeatsRejectedCandidates/REBALANCE_SAME_CANDIDATES in both openers (A,B).
- fair-share-candidates, dead-url-withdrawals (#551), dilutor-page-groups (#543) contracts: disjoint lists, cap safety, withdrawal subtraction, no-op reruns, stable group bindings (B).
- #573: 23-candidate earlier idea, Kybella after_cap=0 with 24 eligible (A,B).

## Pitfalls and removers

- Self-reservation in the tally (A,B): rebuild tally without the mutable entries; do not drop a whole site's carrier entry (B).
- Narrow later idea blocked by a movable earlier one (B R3): pass-1 matching over both. Proof: old idea eligible A/B held both, new only A: old moves to B, new gets A.
- Partial commit or stale snapshot (B R4): one batch under the locked ledger.
- Rejected-list detection and churn (A,B): deterministic order, no-op reruns, no new idea IDs.
- Group contracts and closed entries untouched (B R6).

## Where slots differ

- Scope of the re-share. A: every unchosen pending idea network-wide, because the cap is network-wide (projectedDilutorTally counts other sites' pending lists), so another site's pass-2 extension can still starve a later append. B: the site's own mutable ideas; network-wide reassignment left as a future question (B Q2).
- Trigger. A: every opener run selects over all mutable ideas, with deterministic no-op when nothing changed. B: only when a genuinely new idea or withdrawal taint arrives; otherwise nothing is rewritten. Probably equivalent if the no-op holds.

## Open questions

- A valid choice's broad list blocking a new idea: finish existing work (B D2 halt) vs reclaim immediately (needs a choice-binding change) (A,B).
