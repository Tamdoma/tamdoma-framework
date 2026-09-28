# Chart: pool-smell-freeze

## Destination
Frozen network pools pass the content-prep pool-smell gate by construction: `build-pools.ts` refuses any pool that `pool-smell` would reject, and the fixture network's recorded research passes it, so live-replay's live run clears content-prep.

## Forks taken
- [owner](forks/owner.md): research-pools side owns the fix. The ban is right and the recorded observations are wrong. Freeze-time smell check plus re-recorded fixture observations.

## Open forks

## Fog

## Off route
- Exempting `topn_list` pools from the `^top-[0-9]+` ban (content-batch gate calibration). The ban exists to stop formulaic LLM slugs, and a top-N page does not need a `top-N-` slug.
- Changing ban data in `arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`.
- Reopening merged leaves. akrogon treats merged as terminal (akrogon src/phase.ts:186), so the fix is a new leaf.
Handed off 2026-09-28
