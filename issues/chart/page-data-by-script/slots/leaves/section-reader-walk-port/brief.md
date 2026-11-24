# Brief: section-reader-walk-port

## What

Port the Buffalo walk's fix for #806 (`website/src/utils/section-content.ts`, `normalizePage`, `unclaimedBlocks`, as the operator verified it under need N3) into `.claude/skills/dev-build-astro/kit/section-content.ts` as the framework's one block reader, keeping the existing exported names.

## Why

The #806 seed decision locks the walk's fix as canonical after the operator verifies the walk's results. Today `toBlock` drops any block key it does not know (#821).

## Done-criteria

1. `kit/section-content.ts` holds the walk's reader as N3 verified it, with the Buffalo commit or working-tree state it came from named in the implementation report.
2. On agent-shaped Buffalo page data this leaf commits (`home/kenmore.json` services grid), the reader returns each of the 12 pests once, not as both cards and link tiles.
3. On agent-shaped Buffalo page data holding a review quote and a nested list (#821), the reader returns every unit, none dropped.
4. `sectionBody`, `sectionProse` and `sectionParts` keep their exported names and callers.
5. The byte copies `hooks/tests/fixtures/composition-spine/stage11-site/src/utils/section-content.ts` and `schema-spine/fixture-site/src/utils/section-content.ts` match the ported reader, and the composition spine and schema spine pass with it.
