# Fork notes, slot A: dilutor-overlap

## Q1 · cross-site rule at fresh allocation

- Pick: per-URL site cap, one integer config field (optional, read-time default), enforced inside the existing fitted draw. Each page keeps `hashOrder(eligible, '', seed)` order but skips a URL already carried by `cap` other sites; reuse inside the same site stays allowed. Site use counts unaffected peers' on-disk `dilutors.json` plus affected sites drawn earlier in config order. Shortfall refuses `INSUFFICIENT_AUTHORITIES` with the capped-out count; remedy is more citations (network-research) or a higher cap. Cost: draws change for any fresh re-plan, and a small pool now refuses where it used to pass.
- Rejected: pairwise set-overlap budget (needs a pair metric plus a search to satisfy it, more moving parts than a count; a cap bounds pair overlap anyway). Per-site citation sourcing (one research session per site, more probes and judgment cost, no guarantee of difference when the subject is the same). Least-used-first reorder (spreads more but replaces the seeded order; a cap is the stated rule).
- Evidence: better-than-training, link-allocator.ts allocateEligibleDilutors and allocateDilutors (excludeUrls already exists for appended pages), network-plan.ts affected-site loop, schema `dilutor_count_range` default 2-4 (2026-10-29). Practitioner tier: only vendor and forum write-ups found (respona.com, legiit.com, blackhatworld threads, searched 2026-10-29) naming "same outbound links on every site" as a footprint and an anecdotal 20%-of-network ceiling; no Google documentation names a threshold. So the cap value is a configurable policy, not a researched constant.
- Pitfalls: cap unsatisfiable at target size; removed by a done-criterion at real target size with a real pool (pass) and a too-small pool (refusal). Order dependence on affected subsets; removed by counting peers from disk.

## Q2 · measurement

- Pick: one shared rule function (site use per URL, over-cap list) in dilutor-contract.ts, used by the allocator and by a network finding in verify-network.ts that reads every site's final `dilutors.json`. Fails when an over-cap URL is carried by any never-deployed site (redistributable); deployed-only overlap prints as measured, not failing, because only cadence can change those pages.
- Rejected: an audit-core pair metric (needs threshold calibration plumbing); allocator-only enforcement (misses swaps, appended pages and predeploy candidates).
- Pitfalls: a hard fail on deployed legacy networks would block every cadence cycle; removed by the deployed-only rule. Every other writer that picks a new URL (appended-page draw, predeploy swap candidates) applies the same function so the check only catches regressions.

## Q3 · redistribution with update cycles

- Pick: a rebalance command beside predeploy-dilutor-swap.ts that computes over-cap URLs over never-deployed sites, keeps the first `cap` carrying sites in config order and opens one pending `dilutor_refresh` idea per excess site (candidates eligible on every citing page and under cap), sharing the predeploy script's cycle-opening code; re-entry at `--at content-review` as today. Deployed sites are listed not covered; cadence stays their route.
- Rejected: re-running fit allocation on update runs for never-deployed sites (rewrites every body that cites a dilutor, a full content re-run); mass outbound changes on deployed pages (a sudden network-wide link churn is itself a pattern, and changes live pages outside cadence caps).
- Pitfalls: a site with no under-cap candidate halts naming site and URL; the predeploy candidate filter today ignores cross-site use, fixed by the shared function.

## Questions the fork does not ask

- Should the cap default bind existing networks on their next fresh plan, or only new configs? I would let it bind; a refusal is loud.
