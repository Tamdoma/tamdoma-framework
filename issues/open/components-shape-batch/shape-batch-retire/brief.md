# Brief: shape-batch-retire

## What
Inline content-shape extraction on the L04 sample stays the only shape discovery path in design-create-components. The sample is every CUSTOM page plus the first page per stem, with one merge owner.

The unused batch path retires:
- the `prep` route;
- `unit_execution` and its `allowed_prep`;
- the parallel declarations that exist only for it;
- `subroutines/prep/compute-batch-assignments.md`;
- the `design-shape-extraction-batch` skill.

Any direct caller migrates. Skill registries, contract checks, parity and meta-batch slot rendering stop listing the retired skill.

## Why
#138: two shape discovery paths exist, and they use different sample sets. The unused batch prep partitions every scoped page, not the L04 sample, and falls back to all pages (compute-batch-assignments.md:104-120). Its worker has no named reads and receives no `spec_path`. A consumer that takes the batch path gets a different component inventory from the documented inline path.

## Done-criteria
1. The L04 fixture (three stems, two CUSTOM pages) yields exactly five samples through the inline path, and a page whose stem resolves to nothing is its own sample.
2. design-create-components declares no `prep` route, no `unit_execution` batch path and no parallel prep. A handoff asking for the `prep` route is refused as an unknown route.
3. No skill folder, registry entry, blueprint phase, orchestrator doc or meta-batch slot list names `design-shape-extraction-batch` or design-create-components' `prep/compute-batch-assignments`.
4. (A) `bun run hooks:parity`, `bun run contracts:verify` and `bun run skills:scan` pass with the batch skill folder and route removed.
5. Real run (A,B): one recorded real design-create-components `default` route run on the L04 fixture discovers shapes inline on its five samples with one merge and reaches no batch path. The recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest`.
