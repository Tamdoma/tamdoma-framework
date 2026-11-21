# Brief: schema-spine-rerecord

## What

Re-record the schema-spine worker with one real run on the head that holds `form-component-wiring`, `kit-contracts` and `shown-rule-one-definition`, `template-family-key`: `bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage worker`. The recording is re-recorded, never hand-patched; its meta is what the recorder writes. The worker consumes the committed producer-local output, which this chart does not change. Before the paid launch, the worker-only staging in `schema-spine/scripts/capture.ts` `workerStage` and the worker spec under `fixtures/schema-spine/family/specs/` are brought to main's page-data contract: `phases/page-assembly.md` dedicated-page Step 3 reads `src/data/_approved/pages/<slug>.json`, while the fixture stages only `src/data/pages/` and its home spec imports `../data/pages/home.json` (slots/leaf-review-B.md F8).

Observable outcome: the the schema-spine worker replay runs on a recording whose inputs match the current page-assembly.md.

## Why

`form-component-wiring` (page-assembly.md step 6, read by dev-assemble-batch) and extraction-lane `kit-contracts` and `shown-rule-one-definition`, `template-family-key` (the dev-build-astro kit now delivered to batch children, section G) changed model-facing inputs of this recording (signposts 5a and N1, correction 2026-11-20); composition-contracts `template-family-key` (page-assembly.md step 2 route parameter sentence) changes it too (composition-contracts forks/contracts.md pick 6, 2026-11-21). Consumed output: the merged texts of those four leaves are the recorded inputs.

## Done-criteria

1. The recording under `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/` comes from one real run on a head containing `form-component-wiring`, `kit-contracts` and `shown-rule-one-definition`, `template-family-key`, its meta as the recorder writes it, the recorder's revision field equals the capture head, and `git merge-base --is-ancestor` shows each blocking leaf's merge commit in it (extraction-lane leaf-review-B LR11), and the replay passes on it, the replay project materializing the same approved inputs the capture staged (extraction-lane leaf-review-B LR10); the staged worker handoff names the approved mirror the page procedure reads, checked before the paid launch. Proof: `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts`.
