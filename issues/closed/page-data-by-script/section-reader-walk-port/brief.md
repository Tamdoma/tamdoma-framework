# Brief: section-reader-walk-port

## What

Port the Buffalo walk's fix for #806 (`website/src/utils/section-content.ts`, `normalizePage`, `unclaimedBlocks`, as the operator accepted it under need N3, supplied 2026-11-24) into `.claude/skills/dev-build-astro/kit/section-content.ts` as the framework's one block reader, keeping the existing exported names.

## Why

The #806 seed decision locks the walk's fix as canonical after the operator verifies the walk's results. The kit reader's `toBlock` drops any block key it does not know (#821); the walk keeps `toBlock` and adds `normalizePage`, which keeps every unit.

## Done-criteria

1. `kit/section-content.ts` holds Buffalo `website/src/utils/section-content.ts` at Buffalo commit 6159d9942 (last changed 71d43ef278), copied unchanged except that `Surface` widens to `string`.
2. On the `services-grid` this leaf copies from Buffalo `27035ebad:website/src/data/home/kenmore.json` (12 pests in both `items` and a `link-list` block), `normalizePage` with `remainingBlocks` returns each pest once, not as both cards and link tiles.
3. On agent-shaped Buffalo page data holding a review quote and a nested list (#821), `normalizePage`, `unclaimedBlocks` and `blocksMarkdown` return every unit, none dropped.
4. `sectionBody`, `sectionProse` and `sectionParts` keep their exported names and callers.
5. The byte copies `hooks/tests/fixtures/composition-spine/stage11-site/src/utils/section-content.ts` and `schema-spine/fixture-site/src/utils/section-content.ts` match the ported reader, and the composition spine and schema spine pass with it. The copy under `schema-spine/recordings/worker/output` is recorded output and stays as recorded.
