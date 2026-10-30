# Brief: dilutor-rebalance

## What

Consumes from `dilutor-site-cap` (blocked-by): the projected tally, `DILUTOR_MAX_SITES_PER_URL`, the keeper function and the deployed-set helper in the shared rule.

- New CLI `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts <network_id>`, beside `predeploy-dilutor-swap.ts` and sharing its cycle-opening code. It asserts the fit binding is current (`PLAN_FIT_STALE` before any write). For each URL carried by more than 3 sites, every never-deployed carrier that is not a keeper gets one pending `dilutor_refresh` idea in the open update cycle (or a new cycle with `baseline: 'none'` rows, as predeploy does). The idea's candidates are URLs eligible on every citing page of that site, not linked on those pages, and newly takeable under the projected tally. Sites are worked in config order, and each site's new candidates join the tally before the next site's list is computed. One ledger write. The network then re-enters at `--at content-review`. Halts: `REBALANCE_NO_CANDIDATES` naming site and URL when a list is empty, and `REBALANCE_SAME_CANDIDATES` when the site already holds a rejected idea for the same URL with the identical candidate list. A site that already holds a pending idea for the URL gets nothing new. The receipt lists deployed carriers as not covered.
- `predeploy-dilutor-swap.ts`: candidates also drop URLs the citing site may not newly take, and each site's new candidates join the tally before the next site's list is computed.
- `verify-network.ts`: after the per-site loop, when the run has no other findings, it halts `DILUTOR_SITE_OVERLAP` if a never-deployed non-keeper, affected or peer, carries a URL on more than 3 sites with no pending `dilutor_refresh` idea for that URL on that site. The halt detail names the URL, its carriers, the non-keepers and the remedy: run `rebalance-dilutors.ts <network_id>`. When that site already holds a rejected idea for the URL, the remedy says to widen fit first, by rerunning arch-discover-providers `finalize/dilutor-fit` (preview, judge, freeze), with its network-research citations step first when the citation pool itself is short. Every URL on more than 3 sites, deployed-only and pending ones included, is written as a `dilutor_overlap:` line in the verify log Summary.
- `.claude/workspaces/seo/satellite-network/runbook.md`: one entry for `rebalance-dilutors.ts` beside the predeploy swap entry.

## Why

#502: a network that already has `update_cycles` keeps its `dilutors.json` verbatim on update runs and has no route that targets cross-site overlap. Today the only predeploy route swaps one failed URL, and its candidate filter can add overlap.

## Done-criteria

1. On a never-deployed network with a URL on more than 3 sites, `rebalance-dilutors.ts` opens one pending `dilutor_refresh` idea on each never-deployed non-keeper carrying it. Its candidates are eligible on every citing page, not linked on those pages, and newly takeable. Keepers and deployed carriers get no idea, and the ledger is written once.
2. When two excess sites compete for one remaining slot of a candidate URL, only the first site in config order lists it.
3. A stale fit halts `PLAN_FIT_STALE`, an empty list halts `REBALANCE_NO_CANDIDATES` naming site and URL, and a repeat of a rejected idea's identical list halts `REBALANCE_SAME_CANDIDATES`. Each halt leaves the ledger bytes unchanged.
4. A second run while the ideas are pending opens no new idea for those site and URL pairs.
5. `predeploy-dilutor-swap.ts` never lists a candidate the citing site may not newly take, including one taken by a site earlier in the same run.
6. `verify-network.ts` with no other findings halts `DILUTOR_SITE_OVERLAP`, naming URL, carriers, non-keepers and remedy, when a never-deployed non-keeper carries an over-cap URL with no pending idea. This holds when that site is a peer, not affected. With a pending idea for that pair the run reaches the existing update findings instead. A network whose over-cap URLs sit only on deployed sites passes. Every over-cap URL appears as a `dilutor_overlap:` line in the log Summary.
7. From an over-cap never-deployed fixture network, `rebalance-dilutors.ts` followed by a recorded choice and the existing swap repair and assembly makes the next verify run apply the swap, with the URL on at most 3 sites and no `DILUTOR_SITE_OVERLAP` halt.
