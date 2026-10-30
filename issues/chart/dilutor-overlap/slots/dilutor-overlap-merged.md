# Merged fork notes: dilutor-overlap

Sources: dilutor-overlap-A.md, dilutor-overlap-B.md, dilutor-overlap-C.md (2026-10-29).

## Q1 · cross-site rule at fresh allocation

- Per-URL distinct-site cap enforced inside the fitted draw, reuse inside one site free, peers' on-disk `dilutors.json` seed the tally, affected sites add in config order (A,B,C). Shortfall reuses `INSUFFICIENT_AUTHORITIES`, remedy widens fit (more citations or re-judging), never relaxes the cap or count (A,B,C).
- Order inside a page: least-used first with `hashOrder` tie-break (B,C); keep `hashOrder` and only skip at-cap URLs (A). Constrained pages first to reduce greedy refusals (B).
- Cap value: integer config field with read-time default 3 (A); `max(1, ceil(sites/2))`, no field (B); constant 2, no field (C).
- No config field: Ajv runs without `useDefaults` (satellite-ledger.ts readSatelliteConfig), so each reader would hand-resolve a fallback (B,C). A's field needs that resolver.
- Rejected: pairwise set budget (A,B,C), per-site sourcing (A,B,C), cap 1 (B,C).
- Evidence: link-allocator.ts allocateEligibleDilutors no sibling state (A,B,C); fixture-network-2026-q1 judged eligibility, 4 sites, 82 eligible URLs of 219, sets of 2-7: cap 2 impossible at seeded counts (a Family Handyman drain URL forced on 3 sites), cap 3 has a complete assignment on the 74 valid rows, cap 2 feasible only when every page draws the minimum 2 (B, measured). The fixture's `site-3/contact` needs 4 with 2 eligible even uncapped, and its fit-input pages hash differs from the eligibility artifact (B). dilutor-fit.test.ts seeds every page all-eligible, so no test proves capacity (B,C). Practitioner: only vendor/forum footprint claims and an anecdotal 20%-of-network ceiling (A); DomCop and Matt Diggity give no numeric cap (B); Google link-spam policy names no shared-citation threshold (B,C).
- Pitfalls: cap unsatisfiable at target size, removed by a real-size test with a judged pool (pass) and a too-small pool (refusal) (A,B,C); greedy refusal is not infeasibility proof (B); counts must be distinct site ids per exact URL with one shared function (B).
- Open: URL-only or host too (C); does the fit layer owe a minimum eligible-set size (C); concentration cap vs pairwise guarantee (B).

## Q2 · measurement

- One pure rule function (tally, over-cap finder) shared by every writer and a network finding in `verify-network.ts` reading every site's final `dilutors.json` (A,B,C). Other writers apply the same filter at write time: appended-page draw, predeploy candidates, recorded swap application in network-plan and finalize-network (B,C; finalize-network.ts:460 writer named by C).
- Legacy over-cap: fail only where redistributable (never-deployed), deployed-only measured (A); hard refuse until a coordinated repair is opened (B); not a hard fail for pre-rule networks (C).
- verify-network does not compare body links with `dilutors.json`; it compares bodies with the weave manifest, whose dilutor rows come from the brief's planned dilutors (B,C). B wants a plan-vs-body comparison; C treats the manifest chain as covering bodies.
- Rejected: allocator-only (A,B,C), audit-core pair metric (A,C), new standalone phase (B,C), advisory-only (B).

## Q3 · redistribution with update cycles

- Recorded `dilutor_refresh` ideas, `preservedDilutors` stays, no update-run redraw (A,B,C).
- Never-deployed: an opener beside predeploy-dilutor-swap computes over-cap URLs, keepers stay, each excess site gets one pending idea with candidates eligible on every citing page, unlinked and under cap, re-entry at content-review (A,B,C). Keepers by config order (A,C); smallest withdrawal set by page cost (B); deployed-first keepers so live pages change least (C, question).
- Deployed: covered through publish cadence `dilutor_refresh` with the same filter (B,C); not covered (A).
- Cost: per idea one choice unit per site plus one links-repair unit per citing page with full anchor re-judging (B,C); C's estimate at reporter scale, about 90-100 ideas to reach cap 2. No measured token or dollar figure (B).
- Pitfalls: no common replacement across a site's citing pages yields a recorded null, site stays over cap and visible (B,C); duplicate opener runs guarded by the existing pending-idea skip (C); concurrent ideas consuming the same remaining slot need joint reservation (B).

## Where slots differ

1. Cap value and form: field default 3 (A), half-network formula (B), constant 2 (C).
2. In-page order: skip-only (A) vs least-used first (B,C).
3. Legacy over-cap at verify: redistributable-only fail (A), hard refuse (B), not hard (C).
4. Deployed sites: out (A) vs cadence route (B,C).
5. Keeper choice: config order (A,C) vs smallest page cost (B) vs deployed first (C).
