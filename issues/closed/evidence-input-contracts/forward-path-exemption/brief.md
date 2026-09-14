# Brief: forward-path-exemption

## What
Narrow the forward-path decision in `validateManifestInput` (`validate-handoff-schema.ts:849-873`) so a required path input skips the existence check only when (a) it is in `inPhaseInputKeys` with a file-shaped candidate whose normalized substituted path equals the normalized input value (B: `resolveInPhaseInputProvenance` at `:337-362` currently accepts directory-shaped candidates through `outputPathSatisfiesDeclaredPath`, which matches descendants), (b) it is in `absentByDecision`, or (c) its normalized value equals the normalized declared `deliverable_dir` itself (trailing slash and framework path forms equal, B). A required path merely located inside `deliverable_dir`, or under a directory-shaped earlier producer, is validated for existence like any other input. Tests: nonexistent required file inside `deliverable_dir` with no producer fails (B's reproduction shape); nonexistent file under a directory-shaped earlier producer fails; later producer fails; sibling file of an exact earlier file producer fails; exact earlier file producer passes; input equal to `deliverable_dir` in either spelling passes. Identify shipped-flow fixtures in `validate-handoff-schema.test.ts` whose producer setup relied on the directory exemption and correct their declarations rather than creating the required file. Outcome: code matches `handoff-schema.md:178`.

## Why
Any required file under the output directory, or under a directory-shaped earlier producer, currently passes with no existence check, so a missing evidence file becomes valid by pointing the output directory at its folder. The hook creates the directory, not the file.

## Operator inputs
None.

## Done-criteria
1. The six validation cases above pass with the stated outcomes (B).
2. A shipped multi-entry route with an exact earlier file producer still validates without the file existing (existing behavior).
3. The corrected shipped-flow fixtures are listed in the leaf report with the declaration change made for each (B).
4. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.
