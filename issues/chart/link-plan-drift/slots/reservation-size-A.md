# reservation-size: A's notes (2026-11-08)

## Pick

Keep the selector and its two passes; change what counts as the batch. Every opener run (predeploy swap and rebalance) selects over its new ideas plus every still-pending `dilutor_refresh` idea that holds no valid choice file, network-wide, with those ideas' old lists removed from the projected tally first. Pass 1 then guarantees one candidate per idea across old and new ideas under the cap; pass 2 shares the leftover round-robin as today. Pending ideas whose list changes are rewritten through the existing rewrite path (the same one that drops a withdrawn URL). An idea holding a valid choice keeps its list unchanged, because choice validity requires the list to equal the recorded one.
Cost: earlier ideas can lose part of their list (never their pass-1 guarantee); no paid choice is lost, since only unchosen ideas move. An idea with a valid but unfinalized choice still reserves its whole list.

## Rejected

- Reserve one candidate per idea (pass 1 only): removes the choice judge's options; a null choice then rejects the idea `NO_REPLACEMENT_CHOSEN` far more often. fair-share-candidates design Q3 kept pass 2 for exactly this (rebuttal-B B2).
- A fixed list bound (for example 3): fair-share-candidates rejected it as reusing the cap constant for another meaning; any constant still exhausts at the (k+1)th append on a small pool.
- Same-site ideas share one overlapping pool: two ideas of one site could choose the same URL, which applyDilutorSwaps leaves half-applied (fair-share design, final-check B).
- Re-share same-site only: the cap is network-wide (projectedDilutorTally counts other sites' pending lists as carriers), so another site's pass-2 extension can still starve a later append.

## Evidence

- better-than-training · dilutor-opener.ts selectSwapCandidates: pass 1 max-flow matching under `DILUTOR_MAX_SITES_PER_URL - carriers`, pass 2 round-robin until no idea can take another; poolOf excludes the site's pending URLs; read 2026-11-08.
- better-than-training · dilutor-contract.ts projectedDilutorTally counts pending candidate_urls in open cycles as carriers; DILUTOR_MAX_SITES_PER_URL = 3 (Haiku fact report, spot-checked selector).
- better-than-training · update-units.ts isValidChoiceFile: choice.candidate_urls must equal the idea list exactly (Haiku fact report).
- better-than-training · subroutines/units/dilutor-choice.md: the judge picks the one candidate that fits every source page, or null.
- better-than-training · issues/closed/recorded-plan-fit/fair-share-candidates brief and design Q3: one selector for both openers; non-overlap per site counting earlier runs' pending ideas; list bound rejected.
- operator-tier report · #573: site-10's earlier idea held 23 candidate_urls, the Kybella swap halted after_cap=0.
- runbook.md predeploy_dilutor_swap: each run already rewrites a pending idea holding a withdrawn URL and invalidates its old choice files.

## Pitfalls

1. Self-reservation: the re-shared ideas' own old lists must leave the tally before selection, or they block themselves. Done-criterion: two sequential withdrawals on one site whose eligible pool covers both get two non-empty, disjoint lists, with no URL past the cap.
2. Losing a made choice: only ideas without a valid choice file move; done-criterion that an idea with a valid choice keeps its list and choice bytes.
3. Determinism and churn: ideas in config-site then replace-URL order as today, so an unchanged rerun rewrites nothing.
4. True exhaustion still halts before any write with the existing counts.

## Question the fork does not ask

Should an idea with a valid but unfinalized choice shrink to its chosen URL? That invalidates the choice under today's validity rule; A leaves it unchanged.
