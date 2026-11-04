# Brief: recorded-citation-refresh

## What

On a recorded network (the marker and page selection delivered by recorded-fit-pages, consumed here), `build-pools.ts --check` validates only `citations.json` and runs the fit evidence verdict against the recorded pages, update cycles or not, with no pool-size needs and no redraw. Build mode appends accepted new citation observations to the frozen `citations.json`, writing nothing else. SKILL.md, `discovery/search-pools-citations` and the runbook remedies name this refresh: citations, then fit, then topic-facts, then rerun the remedy.

## Why

The runbook says to widen fit "with its network-research citations step first when the citation pool is short". On a network planned under older draw rules that step cannot run: `build-pools.ts` rebuilds every pool against today's `requiredPoolCounts` and redraws in `parityGate`, so it halts `FROZEN_POOLS_INVALID` or `POOL_DRAWS_FAILED` (#523, #524). New citations are the only way to add zero-carrier URLs when every eligible URL sits at the 3-site cap.

## Done-criteria

1. On a recorded network whose frozen QA pools are below today's need, `build-pools.ts --check` exits 0 when citations and fit evidence are current, without `FROZEN_POOLS_INVALID` or `POOL_DRAWS_FAILED`.
2. On that network, build mode with new citation observations appends the accepted new URLs, skipping URLs already frozen (case-insensitive); existing citation entries and every file under `pools/` stay byte-identical; only `citations.json` is written.
3. A new observation that fails the existing probe gate halts as today and writes nothing.
4. After an append, `--check` exits 4 naming the fit step, and after fit is refrozen it names the topic-facts step, through the existing verdict vocabulary.
5. On a recorded network with update cycles, `--check` reports a stale or missing fit instead of returning 0.
6. On an unplanned network, check and build behave as today: full pool build, size needs and parity redraw.
7. `arch-discover-providers` SKILL.md, `subroutines/discovery/search-pools-citations.md` and the runbook `predeploy_dilutor_swap` and `rebalance_dilutors` paragraphs state the recorded-network refresh order: citations, fit, topic-facts, rerun the remedy.
