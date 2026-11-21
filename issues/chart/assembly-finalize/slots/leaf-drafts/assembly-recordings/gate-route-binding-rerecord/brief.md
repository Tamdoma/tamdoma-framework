# Brief: gate-route-binding-rerecord

## What

Re-record the gate-route-binding build-verify recording with one real run on the head that holds `form-declarations-gate`, `status-page-schema-graph` and `status-page-obligations`, `built-fragment-targets`: `bun .claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts`. The recording is re-recorded, never hand-patched; its meta is what the recorder writes. Before the paid launch, `record-build-verify.ts` stages an admissible handoff: `forms_path` with a synthetic forms.yaml declaring the `test/mpa-navigation` fixture form (`src/components/FormsparkForm.astro`), plus any other input build-verify now requires, such as `schema_recommendations_path`, checked through the public handoff validator (slots/leaf-review-B.md F9, slots/leaf-review-D.md LR3). The replay compares the real transcript with the full enabled route order: the `form-declarations` exclusion and every historical exclusion this capture makes obsolete are removed, and no genuine invocation is filtered out (slots/leaf-review-B.md F10).

Observable outcome: the the gate-route-binding build-verify recording replay runs on a recording whose inputs match the current gate list and post-build-gate text.

## Why

`form-declarations-gate` (new gate row, build-verify input, post-build-gate line), `status-page-schema-graph` (post-build-gate wording) and `status-page-obligations`, `built-fragment-targets` (gate script) changed a model-facing input of this recording (signposts 5a and N1); composition-contracts `built-fragment-targets` (href-gate description and `missing-fragment` repair row in post-build-gate.md) changes it too (composition-contracts forks/contracts.md pick 6, 2026-11-21).

## Done-criteria

1. The recording under `.claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/` comes from one real run on a head containing `form-declarations-gate`, `status-page-schema-graph` and `status-page-obligations`, `built-fragment-targets`, its meta as the recorder writes it, the recorder's revision field equals the capture head, and `git merge-base --is-ancestor` shows each blocking leaf's merge commit in it (extraction-lane leaf-review-B LR11), and the replay passes on it, with every enabled build-verify gate, `form-declarations` included, invoked once in list order and no historical exclusion left. Proof: `bun test --isolate ./.claude/hooks/tests/gate-route-binding-replay.test.ts`.
