# Brief: coverage-page-inventory

## What
The coverage script counts service pages from the selected pack's inventory with a fixed rule. Inputs: `page_inventory` via `shared_pack_root`, cluster ids and counts from `cluster.csv`, taxonomy vocabulary and a taxonomy source flag (`analyst` or `default`) that target resolution records in the manifest, and an agent-written unclear-marks file. It gives add-page advice only for a fully proven zero and fix-this-page advice for a matching page that is not live, and carries method changes through consolidation, the diff and both reports. Consumes: the coverage script from coverage-unavailable-guard, selection from technical-pack-selection, the inventory from technical-page-inventory, the diff script and spine audits from prior-pack-diff, the spine test and capture script from backlink-audit-spine.

## Why
Today's rule drops 123 of Robert's 145 eligible pages and matches single shared words, producing the wrong heating advice.

## Done-criteria
1. On Robert's inventory and taxonomy, coverage reports air conditioning 7, heating 17, water heaters 2, oil delivery 2 and indoor air quality 5, matching taxonomy phrases within one path segment, plural-tolerant, at any depth, with excluded section names applied at any segment.
2. An agent-marked unclear page, or a matching row that is `incomplete` or `conflicting`, that could move a cluster across 0, 1 or 2 makes that cluster `unavailable` with the reason.
3. A zero gets the add-page seed, worded as no page found in the dated crawl with add one or confirm the service is not offered, only when the crawl is recorded complete and rooted at the site root, the taxonomy flag is `analyst`, no not-live page matches and no unavailable trigger applies. Otherwise it gets no seed.
4. A matching page that is dead, redirected or noindex is listed separately with a fix-this-page seed. `one` gets no seed and no severity. `covered` is never worded as adequate.
5. Every coverage result shows the crawl date.
6. A prior pack whose coverage entries lack `crawl_date` makes the diff mark this run as the coverage baseline, and a missing cluster is never defaulted to `zero`.
7. A site whose healthy pages emit no technical findings still has its pages counted.
8. In the replayed audit spine, pack selection, the inventory mapper and coverage counting, with the unclear marks replayed, runs for real on its upstream stage's output and its output feeds the next stage.
