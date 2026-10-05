# Brief: slice-boundary-anchors

## What
Repair `.claude/hooks/tests/orchestrator-wrapper.test.ts:194-205`. It slices `design-create-design-system/SKILL.md` frontmatter between `- key: output_path` and `- key: business_name` and asserts the slice has no `path_class`. When either anchor is missing, `indexOf` returns -1, the slice is empty or wrong, and the test passes. After this leaf it asserts both anchors are found, in order, and that the slice starts with `- key: output_path`.

## Why
A rewrite of design-create-design-system cannot change frontmatter (1a), but a later fix commit or field reorder could. The guard must then fail, not pass on an empty slice.

## Done-criteria
1. With `path_class` added inside the `output_path` entry and `- key: business_name` then removed or moved before `- key: output_path` (counterexample on a copy of the text), the check reports the missing anchor instead of passing. (C)
2. On today's skill text (anchors at `SKILL.md:60,63`) the check passes.
