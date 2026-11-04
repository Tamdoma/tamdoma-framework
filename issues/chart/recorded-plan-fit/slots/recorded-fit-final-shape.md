# Proposed final shape: recorded-fit (A's autopilot pick, round 1, 2026-11-02)

Corrections adopted from the rebuttals are marked [corr: source].

## Q1 · recorded pages

- One page-selection function decides the pages every fit producer and consumer binds: `dilutor-fit.ts` `boundFitInput` (so `--preview`, `--freeze`, `--check`, `topic-facts.ts` `boundFactsInput`), `dilutor-opener.ts` `loadSwapContext`, `network-plan.ts` fresh-plan fit gate, `build-pools.ts` evidence verdict.
- Recorded marker [corr: C R1]: the ledger's `phase_log` holds at least one `network-plan` entry with `status: 'completed'`. Then every config site's `03-ia/sitemap.json` must load, else halt naming the site and file. No completed entry: today's draw preview. A later failed replan does not un-record the plan. dilutors.json is not part of the marker.
- Recorded pages: each config site's recorded sitemap pages in config order. Pending appended pages of an open cycle are not bound (their fit comes from the bound proposal, plan D8; no reachable consumer reads them from eligibility). (B)
- Count per recorded page: the existing digest formula over the recorded sitemap `seed` and the config `dilutor_count_range`, one exported function shared with `previewSiteDraws`; equals the dilutors.json row length on drawn pages (C R2), never missing. dilutors.json row length rejected as source: second file, absent rows.
- Home title [corr: B3, C R3, D1]: the draw preview gives the home page the same `display_title` network-plan stages (persona business name; recorded snapshot title first where network-plan uses it), so a fit frozen before planning stays current after planning. `pagesHash` keeps its fields. Open for the plan: `checkDrift` results for recorded networks must not change.
- Staged swap and rebalance test networks seed a completed `network-plan` entry. [corr: D2]

## Q2 · citations on a recorded network

- `build-pools.ts` on a recorded network (Q1 marker): `--check` validates `citations.json` only (existing `checkPoolFile`) and runs the fit evidence verdict against recorded pages on every recorded network, also when update cycles exist [corr: D3]; no `expectedFiles` pool needs, no `parityGate` redraw. Build mode appends accepted new citation observations to the existing frozen entries through the existing probe gate and citations body builder; existing entries and `pools/**` byte-identical; only `citations.json` written.
- After an append, `--check` names the resume steps through its existing vocabulary (exit 4: fit, then facts, since facts bind citations). The runbook remedy order: citations refresh, fit, topic-facts, then rerun the remedy. No facts binding change. [corr: D3 partly; A keeps exit 4 as the route, not a failure]
- SKILL.md route and `discovery/search-pools-citations`: on a recorded network the citations part runs as a refresh without the `EMPTY` condition and without other pool kinds.

## Q3 · candidate scarcity

- One shared candidate selector in `dilutor-opener.ts` for `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts`.
- Pass 1 [corr: B1, D4]: across every idea in the run, find one takeable candidate per idea by exact capacity matching (URL capacity = cap minus projected carriers, carriers reuse free), so a first pick is found whenever any assignment exists.
- Pass 2: extend lists round-robin, one URL per idea per turn, from leftover capacity until none is left; every offered URL is reserved (K2/K7 kept). No new constant.
- True exhaustion (no assignment for an idea): halt as today before any write, naming each exhausted site with counts after each filter (eligible on all citing pages, after already-linked, after cap, after same-run reservations). The remedy is Q2's citations refresh, which adds zero-carrier URLs.
- Rejected: removal terminal (C; new outcome across four surfaces; Q2 now gives exhaustion a working remedy), keep greedy refusal only (B; leaves the structural four-site impossibility), D's list bound of 3 (reuses the site cap constant for another meaning).
- B2 stays a cost: a list built from leftover capacity can still miss the only body-suitable URL; the choice unit's `null` rejection then shows it.

## Q4 · stock

- Repair route only; recorded QA pages stay; #510 closure text says "route repaired, shared QA stock accepted".
- Named remaining exposure [corr: C R6]: an update-cycle replan of an affected pre-#462 local_qa site still redraws in `network-plan.ts` under `excluded_qa` and can halt on pool size; recorded in Off route for the next door.

## Leaves (one issue, three leaves)

- `recorded-fit-pages`: Q1.
- `recorded-citation-refresh`: Q2, blocked-by `recorded-fit-pages` (consumes its marker and page selection).
- `fair-share-candidates`: Q3, parallel.
