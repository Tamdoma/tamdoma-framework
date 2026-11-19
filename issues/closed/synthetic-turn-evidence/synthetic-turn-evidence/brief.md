# Brief: synthetic-turn-evidence

## What

`collectObserved` in `.claude/hooks/infrastructure/effort-evidence.ts` skips assistant entries whose `message.model` is `<synthetic>` (Claude Code's own entries such as "No response requested." and API-error texts, which carry no effort and zero usage). Models, efforts, host versions and the message count therefore describe only real model requests. Both the fork and inline evidence paths go through this one function. Crashed-child detection elsewhere keeps reading `<synthetic>` entries.

## Why

#688: batch b19 finished DONE with full coverage on the pinned claude-sonnet-5-5. One `<synthetic>` entry among about 20 real ones made `classifyEvidence` return `mismatch` (both the model check and the effort count fail). The mismatch is a hard veto (`verification-gate-failure.ts`), so every later Skill dispatch was blocked until the batch was rerun at about 127K tokens.

## Done-criteria

1. A complete, attributed transcript with real turns on the pinned model and effort plus one `<synthetic>` entry classifies `verified`. It fails before the change and passes after.
2. The same transcript with one real turn on a different model, or a different effort, still classifies `mismatch`.
3. A complete interval whose only assistant entries are `<synthetic>` classifies `no-model-request`. An incomplete one stays `unverified`.
4. A crashed child whose transcript ends on a `<synthetic>` entry is still judged ended by the existing child proof (its existing case keeps passing).
