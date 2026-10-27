# Brief: output-dir-identity

## What

Make a batch manifest's `output_dir` resolve to one canonical folder however it is spelled, so `batch-lane.ts create` and the unit-outcome reader agree on every unit path. One exported resolver in `.claude/skills/_shared/scripts/unit-outcomes.ts` replaces the rule copied in `batch-lane.ts` `resolveOutdir`; the readers in `unit-outcomes.ts` (`unitPathOf`, `resolveDeclaredPath`) compare resolved paths, not spellings; `requestIdFor` hashes the normalized key (trailing slashes stripped, repeated slashes collapsed, repo-absolute spelling kept), never the resolved filesystem folder. (A,C)

## Why

A design-create-mockup round with `output_dir: /.spec/.../mockups/` produced `//` unit paths; the reader then treated each finished unit as relative, prefixed output_dir again and reported every unit unfinished, stopping the round (framework #390). Two copies of one path rule had already drifted.

## Done-criteria

1. A manifest whose repo-absolute `output_dir` ends in `/` goes through `batch-lane.ts create` and no item path or `deliverable_dir` in the written batch handoffs contains `//`; failing on current main. (A,C)
2. For that manifest, after each unit's declared output and done log exist, the unit-outcome reader reports every unit `complete`; failing on current main.
3. The same manifest spelled with and without the trailing slash yields one request id, and a no-slash manifest's request id equals its value on current main.
4. For the same manifest, `batch-lane.ts rewrite` writes no item path or `sibling_heroes` page path containing `//`. (C)
5. A handoff already written on current main with `//` unit paths reads its finished units as `complete`.
6. Relative, empty and repo-absolute `output_dir` values without a trailing slash keep resolving to the same unit paths as on current main.
