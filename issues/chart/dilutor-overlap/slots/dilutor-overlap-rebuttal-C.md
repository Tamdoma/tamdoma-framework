# Rebuttal, slot C: dilutor-overlap (disagreements only)

Code claims inspected at HEAD on 2026-10-29.

## Misstatements

M1. Keeper choice lists C on both sides ("config order (A,C)" and "deployed-first (C)"). My pick was config order. Deployed-first was my unasked question in Q3, not a position.

M2. Legacy over-cap lists "not a hard fail for pre-rule networks (C)" as a pick. My notes put hard-fail vs advisory under "Question the fork does not ask" and made no pick. Same for deployed-first keepers above: questions are being merged as positions.

M3. The Q1 evidence line uses B's fixture measurement (sets of 2-7, cap 2 impossible at seeded counts) without its weight limit. That eligibility artifact is stale by the merged notes' own line (its fit-input pages hash differs from the artifact), and it contains a row infeasible even uncapped (`site-3/contact` needs 4, has 2 eligible). A broken fit input proves the refusal case fires; it does not calibrate the cap value.

M4. My reporter-scale cost was about 90-100 ideas *at cap 2*, plus at least that many page repairs. The merged line drops both the cap dependency and the repair count, which is the larger half of the cost.

## Where slots differ: positions held

D1. Cap value and form: constant 2, no field. Against the half-network formula: it weakens as the network grows (10 sites allow one URL on 5, 50 sites on 25), which keeps the reporter's harm at a fixed proportion forever. Against a config field defaulting to 3: a field needs a hand-written resolver at every reader because Ajv runs without `useDefaults`, and 3 has no evidence behind it beyond fitting the stale fixture in M3. Constant 2 is 20% of the reporter's 10-site network, one definition shared by writer and checker, and the agreed refusal with a fit-widening remedy is the intended outcome when a pool cannot meet it.

D2. In-page order: least-used first. Skip-only keeps drawing the same hash-front URLs on every page until they hit cap, which maximizes late-page shortfalls. Against constrained-pages-first scheduling: it adds a page-ordering mechanism whose only job is avoiding refusals we already accept and name; the remedy for a short page is a wider fit set, not a smarter greedy order.

D3. Legacy over-cap at verify: against hard refuse (B). A network built before the rule exists would fail verify on every unrelated update for a state no new action created. Measurement with the Q3 route available is enforceable; a hard gate before redistribution runs punishes the wrong run.

D4. Deployed sites: in, through the cadence. Excluding deployed sites (A) leaves the footprint live exactly where it is indexed, and cadence `dilutor_refresh` already changes live outbound links for liveness, so overlap is not a new kind of change to a deployed page.

D5. Keepers: config order. It is the same order the fresh allocator's tally uses, so a redistributed network and a freshly planned one converge on the same keepers. Smallest-withdrawal-set is a second ordering rule that can strip a URL from a site a fresh plan would have kept it on.

## Cadence validation question

Yes, with two conditions. `validateSiteEntry` (run-drip-cadence.ts:235) is the right single refusal point for the deployed route: it is the only gate between the proposal and `cycleIdeas` recording ideas in the ledger, and it already refuses bad dilutor input (candidates must be real citations, no self-replacement, no duplicate candidates, `dilutor_fit` count in range with no duplicates, recency on `replace_url`). Cross-site state already threads through it as shared `seenTitles`/`seenSlugs`/`consumed` sets across the per-site calls, so a projected site-tally argument follows an existing pattern.

Condition 1: the tally must be seeded from every site's on-disk `dilutors.json`, not from the proposal. Today `validateSiteEntry` receives no dilutor state at all (pages by id, recency, cadence, count range, domain policy), and the proposal covers only engine-processed sites. A tally built from proposal sites alone undercounts deployed peers that are not in this run. The engine recomputes the tally from disk at validation; it must not trust producer context, which is bound only by config hash and ledger timestamp.

Condition 2: candidates are a menu, not a choice. `dilutor_fit` URLs are definite additions and can be refused at cap directly. A refresh idea's candidates end with one URL chosen later by the choice unit, so validation can refuse any candidate already at cap in the current tally plus this run's definite fits, but two sites proposing the same under-cap candidate can still collide at choice time (B's reservation pitfall). Engine refusal is therefore the backstop, not the whole enforcement; the choice-time or verify-time tally still catches same-run collisions.

What the producer needs: today `proposal-context.ts` gives it the full citation list, count range, cadence, banned and sibling domains, and per-site recency keys only. It cannot see any site's current dilutors, so it cannot target an over-cap `replace_url` that the site actually carries, nor avoid at-cap candidates. Add engine-derived tally lines to that context, computed in the shared proposal-inputs library so producer and engine derive identically (the D11 pattern): per site, its current dilutor URLs; network-wide, the over-cap URLs with their site lists (the targets) and the at-cap URL list (excluded as `dilutor_fit` or candidate). Without the target list the producer guesses; without the at-cap list every proposal risks a whole-run refusal at validation for one bad candidate.
