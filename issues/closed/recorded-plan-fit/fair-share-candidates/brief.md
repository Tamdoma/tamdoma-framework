# Brief: fair-share-candidates

## What

`predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts` choose candidate lists through one shared selector in `dilutor-opener.ts`. Pass 1 gives every idea in the run one candidate whenever an assignment under the 3-site cap exists; pass 2 extends the lists from leftover capacity. Every offered URL is still reserved. When some idea has no possible candidate, the opener halts before any write naming each exhausted site with the candidate count after each filter.

## Why

Both openers reserve every offered candidate for a site before computing the next site's list. With four or more citing sites sharing eligibility, the first three reserve every shared URL up to the cap and the fourth gets nothing, however many citations exist. That is #523's `PREDEPLOY_NO_CANDIDATES` on a URL cited by seven sites and #510's `REBALANCE_NO_CANDIDATES` with 53 over-cap URLs.

## Done-criteria

1. Seven never-deployed sites cite one dead URL and share eligibility with enough under-cap URLs for one each: the predeploy swap records one `dilutor_refresh` idea per citing site, each list non-empty; no URL offered in this run ends on more than 3 projected sites, and the dead URL's existing carriers are unchanged. (B)
2. When a valid assignment exists that the earlier site's greedy pick would block (an early site eligible for A and B, a later one only for A, both URLs one slot short of the cap), both ideas get a candidate.
3. Rebalance with several over-cap URLs in one run gives every non-keeper idea a candidate when an assignment exists, and no two ideas of one site, including a site's pending ideas from earlier runs, share a candidate URL. (B,C)
4. When no assignment exists for some idea, the opener halts `PREDEPLOY_NO_CANDIDATES` or `REBALANCE_NO_CANDIDATES` naming each exhausted site with counts after eligibility on all citing pages, already-linked exclusion, the cap and same-run reservations, and writes nothing to the ledger.
5. A site that already carries a URL on another page can be offered it without using cap capacity, as `maySiteTakeUrl` allows today.
