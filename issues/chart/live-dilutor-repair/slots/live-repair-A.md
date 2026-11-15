# Fork notes A: live-repair

HEAD 048383df93, 2026-11-13. Tier: better-than-training (inspected code) unless marked.

## Q1 route

- Pick a. The opener already has selection, grouping, tally, drain and the receipt; cadence, `prepare-briefs.ts` and `verify-network.ts` already apply a `dilutor_refresh` on a deployed entry (`run-drip-cadence.ts` `cycleIdeas`, `prepare-briefs.ts` `resolveSiteIdeas`). Only `dilutor-opener.ts` `loadSwapContext`/`recordSwapIdeas` exclude deployed sites. Cost: the dilutor-overlap sentence "deployed route through cadence" is amended, and the swap-candidate-drain correction "deployed-site exclusions are unchanged" is superseded for the swap opener only (rebalance keeps deployed keepers).
- Rejected b: copies `loadSwapContext` and its tests (signpost 3a). c: leaves the rebuild blocked. d: network-wide, refuses an open cycle (`run-drip-cadence.ts` `UPDATE_CYCLE_OPEN`), and its `baselineFor` refuses a rebuilt dist.
- Pitfall: writing `baseline: 'none'` for a deployed site corrupts `CycleSite`'s union; removed by building the entry through the function `republishSite` uses, extracted once.

## Q2 withdrawal

- Pick a. The operator runs the swap when they decide the URL goes; that is the same meaning on never-deployed networks today, where a challenge URL is also withdrawn. One meaning, no mode. Every other carrier's audit would halt on the same challenge at its next rebuild anyway, so planning all carriers in one run is the cheaper path. Cost: a healthy page is lost from the network's pool for good.
- Rejected b: makes the command behave differently by deployment state and leaves other carriers to fail one at a time. c: a mode on the command.
- Question not asked: should the challenge itself stop halting on links already published (D's carry)? That is an N4 item, recorded in Off route.

## Q3 pre-write checks

- Pick a. Move every refusal the run can know (deployed snapshot, baseline match against the last `09-deploy` output, cycle placement, candidate exhaustion) ahead of the first ledger write, computed by the same code the locked write re-runs (signpost 7a). The withdrawal stays the first write of a run that proceeds, so the same-run subtraction in `loadSwapContext` still holds: compute subtraction in memory with the URL added, then write withdrawal plus entries plus ideas in one `updateNetworkLedger`.
- Cost: changes swap-candidate-drain 1a's "survives every later halt" to "a refusal writes nothing". The lock's purpose (a rerun sees the URL as withdrawn) still holds for every run that writes.
- Rejected b: today's trap. c: partial coverage after a network withdrawal strands carriers behind `verify-network` `withdrawnRows`.

## Q4 cycle placement

- Pick a, the republish rules: append into an open entry; add to an open cycle; open a new cycle when the last is closed; halt naming the cycle when the open cycle holds a closed entry for this site.
- Rejected b: forgets other open work through `affectedSites`. c: blocks the natural republish-then-swap order.

## Q5 upgrade resume

- Pick a. `render-sites.ts` `renderSites` builds `siteIds ?? affectedSites(...)`; once the swap opens a cycle, a plain rerun narrows to open-entry sites. The receipt names the sites of the pending upgrade not in the open cycle, and the runbook states the order. Done-criterion observes: on a fixture deployed network with site-8 already rebuilt, swap, `content-review` and an upgrade rerun with the original targets reach every site.
- Rejected b: the swap would take over republish's job. c: silent one-site build.

## Q6 early liveness

- Pick c, out of this chart. The report asks for the repair route; a pre-pass is a second caller of the liveness check and doubles every probe per build. One halt per run is acceptable once the repair exists. Cost: a network with several blocked hosts takes several repair rounds.
- Rejected a: adds parts for a rare multi-URL case. b: renders sites that cannot ship.

## Q7 name

- Pick a. A script path, not an operator-typed skill name, but the runbook, `verify-network.ts` remedy text and earlier records name it; updating the header and remedy text costs less than a rename across records. Cost: the name says predeploy.
- Rejected b: rename churn with no behavior gain.
