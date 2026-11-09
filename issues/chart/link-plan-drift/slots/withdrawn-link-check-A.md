# withdrawn-link-check: A's notes (2026-11-08)

## Pick

verify-network reads the ledger's `withdrawn_dilutors` and, after applying dilutor resolutions, measures every page body's links (and each saved `dilutors.json` row) against it. A page still linking a withdrawn URL is "covered" when a pending `dilutor_refresh` idea in an open cycle names that URL and that page's group; covered pages are left to the update lane. Uncovered pages end the run with a network-level halt following the `DILUTOR_SITE_OVERLAP` precedent: only when the run produced no other findings (repairs first), naming URL, site and page slugs, with the remedy `predeploy-dilutor-swap.ts <network_id> <url>` for never-deployed sites (publish cadence for deployed ones, as the runbook states).
Cost: one ledger read and a link scan already done for other link checks; a network whose withdrawn URL lost its idea (rejected NO_REPLACEMENT_CHOSEN) now stops instead of shipping.

## Rejected

- A per-page writer repair finding: the writer cannot fix it alone. Deleting the link breaks `dilutor_link_missing` against the plan, and choosing a replacement is the swap lane's job (eligibility, cap, choice). A repair round would loop.
- Warn only: signpost 6a, a withdrawn off-topic citation would ship silently.
- Halt immediately even when a pending idea covers the page: blocks the very cycle that swaps it.
- Check `dilutors.json` only: the reported case is about bodies (9 published pages), and a body can drift from the plan.

## Evidence

- better-than-training · verify-network.ts has no reader of `withdrawn_dilutors` (Haiku fact report, grep confirmed); writers: predeploy-dilutor-swap.ts and dilutor-opener.ts.
- better-than-training · verify-network.ts applyDilutorResolutions applies chosen swaps to dilutors.json and the manifest's links and placed_dilutor_urls; the DILUTOR_SITE_OVERLAP halt runs only when `buckets.size === 0`, names carriers, non-keepers and uncovered sites, and prints the remedy command; read 2026-11-08.
- better-than-training · runbook.md predeploy_dilutor_swap: withdrawal recorded before selection, survives halts; deployed networks use publish cadence.
- operator-tier report · #573: the withdrawn Kybella URL stayed linked on 9 pages and nothing flagged it.

## Pitfalls

1. Halting the cycle that fixes it: coverage by a pending idea exempts the page. Done-criterion: a withdrawn URL with a pending covering idea passes; the same page after the idea is rejected halts.
2. Repair loop: the finding is a network halt with a swap remedy, not a writer repair.
3. Rerun churn: the halt reads ledger and bodies only, writes nothing.
4. Deployed sites: remedy text names publish cadence; no new command (signpost 4a).

## Question the fork does not ask

None material.
