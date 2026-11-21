# Brief: internal-gate-function-rerecord

## What

Re-record the internal-gate-function fidelity and pre-page recordings with real runs on one head holding `kit-contracts`, `shown-rule-one-definition`, `loader-props-forms` and assembly-finalize's `status-page-schema-graph`, `forms-declared-by-script` and `form-component-wiring`: `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --out-dir <fresh dir> --record`. The recordings are re-recorded, never hand-patched; their meta is what the recorder writes. One fresh evidence directory; commit only a verified pair, since `writeRecordings` replaces each destination separately (B R10).

Observable outcome: the internal-gate-function replay runs on recordings whose inputs match the current dev-build-astro kit, component-build.md and page-assembly prep.

## Why

The blocking leaves change model-facing inputs of both dev-build-astro sessions (phases development-component-build and development-page-assembly-prep): the delivered kit contracts and section G, component-build.md Step 2, and the assembly-finalize texts (signposts 5a and N1, correction 2026-11-20). Consumed output: the merged texts of the six blocking leaves are the recorded inputs.

## Done-criteria

1. The recordings under `.claude/hooks/tests/fixtures/internal-gate-function/recordings/` (fidelity, pre-page) come from real runs on one head containing the six blocking leaves, their meta as the recorder writes it, the recorder's revision field equals the capture head, and `git merge-base --is-ancestor` shows each blocking leaf's merge commit in it (B LR11), and the replay passes on them. Proof: `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts`.
