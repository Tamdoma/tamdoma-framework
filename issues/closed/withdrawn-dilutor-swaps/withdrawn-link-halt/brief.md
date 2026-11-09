# Brief: withdrawn-link-halt

## What

verify-network reads the ledger's `withdrawn_dilutors` and, after applying dilutor resolutions and building update findings, compares the current body links (`bodyLinks`, exact URL, outside the generation-hash gate, whatever the manifest calls the link) of every configured site's written pages against it. Peers are read without joining the writable affected set. A hit on a (site, page, URL) passes only when this run emits an actionable existing repair for it: `dilutor_choice_stale` with a non-empty, withdrawal-free candidate list and the page in the idea's group, or `dilutor_swap_pending` with a healthy, non-withdrawn selected replacement. Choice or swap repairs that cannot act are not emitted. Every other hit halts the run with a named code listing URL, site, pages and remedy, once no other repair findings remain, in the same order as `DILUTOR_SITE_OVERLAP`. The remedy is `predeploy-dilutor-swap.ts <network_id> <url>` for a never-deployed site and publish cadence for a deployed one.

## Why

Tamdoma/tamdoma-framework#573: verify-network never read `withdrawn_dilutors`, so a withdrawn off-topic Kybella URL stayed linked on 9 pages and nothing flagged it. A withdrawal is permanent for the network, and a page that still links it ships the output the record forbids.

## Done-criteria

1. A written page still linking a withdrawn URL, with no pending refresh idea for it, makes verify-network halt with the named withdrawal code listing the URL, site, page and the predeploy remedy; on a deployed site the remedy names publish cadence. The same assessment includes read-only peers without writing their artifacts. A peer's pending idea gives no exemption when this run emits no repair for it. (A,B)
2. A page whose withdrawn link is covered by this run's emitted `dilutor_choice_stale` (usable list, page in group) or `dilutor_swap_pending` (healthy replacement) gets that repair and no withdrawal halt in that run.
3. After a refresh idea for the URL is rejected with `NO_REPLACEMENT_CHOSEN`, the page that still links it halts with the withdrawal code.
4. An idea with an empty candidate list, any remaining withdrawn candidate, or a selected withdrawn replacement emits no non-actionable choice/swap finding. Unrelated actionable repairs remain available. A residual withdrawn body link reaches the named halt when those repairs have settled. (A,B)
5. A pending idea covering one page of a site does not exempt a sibling page outside its group that also links the withdrawn URL.
6. While other repair findings exist, the run emits those repairs and lists the uncovered withdrawal rows in its output without halting; a network with no withdrawn links verifies as today.
