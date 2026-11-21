# Brief: writer-proof-rerecord

## What

Re-record the writer-proof extract recording with a real run on the head holding `kit-contracts` and `shown-rule-one-definition`: `bun .claude/hooks/tests/fixtures/writer-proof/scripts/capture-writer-proof.ts --extract`. The recording is re-recorded, never hand-patched; its meta is what the recorder writes. Before the paid launch:

- `capture-writer-proof.ts` `extract` stages its declared inputs (writer output, compositions, component evidence) inside the consumer and checks their paths there, since `createAcceptanceConsumer` excludes `.claude/hooks/tests/fixtures` (final-check-B F3).
- The synthetic compositions under `fixtures/writer-proof/inputs/compositions/` carry bindings the new Step 3c accepts; today both `water-heater-*.json` declare `blocks` shown with no `binding.props`, and `requiredSectionFieldErrors` fails all 11 sections on the recorded page-data (final-check-B F4).

Observable outcome: the writer-proof replay runs on a recording whose inputs match the current dev-build-astro kit and content-extraction.md.

## Why

`kit-contracts` (the kit now delivered to dev-extract-batch) and `shown-rule-one-definition` (kit section G, Step 3c) change model-facing inputs of this session, whose replay asserts extracted structure (signposts 5a and N1, correction 2026-11-20). Consumed output: the merged texts of both leaves are the recorded inputs.

## Done-criteria

1. Before the paid launch, a session-free `capture-writer-proof.ts --check` stages the consumer, leaves the committed recording in place, and fails when a staged input path is missing or when the shared shown-field predicate fails on any recorded entry against the synthetic compositions; a deliberately bad binding fails it with every path present (B LR7). Proof: `bun .claude/hooks/tests/fixtures/writer-proof/scripts/capture-writer-proof.ts --check`, exit 0 after the fixes and non-zero on the break.
2. The recording under `.claude/hooks/tests/fixtures/writer-proof/recordings/extract/` comes from one real run on a head containing both blocking leaves, its meta as the recorder writes it, the recorder's revision field equals the capture head, and `git merge-base --is-ancestor` shows each blocking leaf's merge commit in it (B LR11), and the replay passes on it. Proof: `bun test --isolate ./.claude/hooks/tests/writer-proof.test.ts`.
