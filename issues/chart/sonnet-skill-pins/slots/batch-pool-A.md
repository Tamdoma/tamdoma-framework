# Batch pool, view A

Read 2026-09-29, main at ccf636557.

## Live mechanism
- `make-batch-slots.sh:8-20` reads only `size` from `batch-slot-pool.json` (`{"size": 5}`) and writes 5 slots with `model: claude-opus-5-5`, `effort: medium`.
- The slot is what forks. `inject-context.ts:269-291` renders the worker body and ignores its `model:`.
- `pretool-skill.ts:174-178` sets the expected pin to the worker's pin and the guard compares it with the slot pin. `contracts-verify.ts:431-437` requires every worker to equal every slot.
- Slot identity: `SLOT_SKILL_PATTERN = /^meta-batch-slot-\d+$/` (`hook-state-tracking.ts:163`) and a copy at `contracts-verify.ts:381`. Used by session-lease, skill-completion, effort-evidence-reconcile.
- Concurrency: `parallel_max` equals pool size (`orchestrator/parallel.md`, `batch-lane.ts:210`, `validate-handoff-schema.ts:1275`). The orchestrator picks the lowest free `meta-batch-slot-<n>`.
- 12 `batch:` workers: write-batch, write-satellite-batch, dev-assemble-batch, dev-extract-batch, design-compose-batch, design-variant-batch, design-shape-extraction-batch, arch-template-build-batch, test-check-batch, test-meta-tag-batch, test-schema-batch, test-rendered-satellite-batch.

## Options
- O1 One Opus/medium pool, unchanged. Batch workers never move to Sonnet. Zero mechanism. Forgoes the highest-volume work (batch writers, extraction), which the article's "well-defined agent tasks you run repeatedly" fits best.
- O2 Pools keyed by `(model, effort)`, generated from the batch workers' oracle pins. Each distinct pair a worker uses gets its own set of slots. A worker dispatches only to slots of its own pair, and equality becomes worker == its pool. A Sonnet pool exists only once a worker's paired record passes, so no idle pool is ever generated. Touches: pool constant shape, generator, slot name pattern in both places, contracts-verify equality, parallel.md slot choice, `parallel_max` per pool, validate-handoff-schema, batch-lane pool size, scratch checker.
- O3 Move the whole pool to Sonnet at one effort. Every one of the 12 workers must pass at that setting, including design-variant-batch and the reviewers. One failure blocks all. Rejected unless every worker passes.
- Ruled out: rewriting slot frontmatter at dispatch. Pins are read at fork time and concurrent rounds would race on the file.

## Recommendation
O2. It removes the problem class (worker and slot disagreeing) instead of guarding it, since the slot's pin is derived from the worker's pin. X1-A foreclosed tiered pools when every skill was Opus. D1 and D2 now allow a per-skill model, which that lock did not anticipate.

## Sub-questions
- Pool size per pair: keep 5 per pool, so concurrency per round is unchanged. A round runs one worker type, so pools do not run at once in normal use.
- Naming: keep `meta-batch-slot-<n>` for Opus/medium so existing slots, receipts and tests are unchanged, and add `meta-batch-slot-<model>-<effort>-<n>` for new pairs.
- Timing: build the mechanism in a leaf now, with only the Opus/medium pool generated until the first batch worker's record passes (D4).

## Pitfalls
- Two copies of the slot name pattern. Both must change together or hooks treat a Sonnet slot as a normal skill.
- Rate limits: two pools at once doubles concurrent forks. Normal rounds use one worker type, but repair lanes could overlap.
- LESSONS 2026-09-26: `claude -p` slot fanout serialized in the scratch harness. The pool test must use separate launcher processes.
