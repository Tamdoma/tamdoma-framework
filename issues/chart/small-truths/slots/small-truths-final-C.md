# small-truths final-shape check, slot C

Date: 2026-12-02. All source reads below are from today.

## [CORRECTION] lines

- **Q1, the two `path` keys get the overlay path check:** holds. `handoff-resolver.ts` `allManifestEntries` lists top-level `optional`, and `applyRemainingOverlayInputs` runs `checkOverlayEntryPath` for any key that map holds.
- **Q4, option d:** holds. `.claude/settings.json` `permissions.allow` holds `Bash(bun:*)`, and `hooks/tests/page-line-contract.test.ts` test "permissions.allow contains Bash(bun:*)" asserts it.
- **Q6, O2:** holds. In the render runner `runFixture` names each result by its `sourcePath`, so a root returned as the one fixture prints as the root path. Nothing derives a name relative to the root.
- **Q9, b with the recording untouched:** holds. I looked for a reason the new path could not work and found none:
  - `capture-analysis-validation.ts` `main` calls `acceptConsumerTrust(CONSUMER)` before `createAcceptanceConsumer`, so a new path is trusted by the script itself.
  - `context-acceptance-consumer.ts` `sweepAbandonedLanes` only empties folders named after a free `*.flock` file in the parent folder. Receipt files in `.temp/capture-analysis-validation/` are not touched.
  - No other `.ts`, `.mjs` or `.js` file under `.claude` names `consumer-pass-two-review` or the old run path.
- **Q9, no replacement stub:** holds as a statement of fact. No `package.json` script runs the file, so a new case runs nowhere. My dissent is a preference and stays recorded.

## Split

Holds. The three issues touch disjoint files and none needs another's result.

One build note for `small-truth-fixes`: the #976 change sits in a script whose only run is a paid capture launch (`LAUNCH.maxBudgetUsd` is `'1.50'`). The leaf can prove the change by typecheck and by reading the two constants, not by running the script. That should be stated in the leaf's proof plan so nobody launches it.

## One defect outside the marked lines (Q1)

The Q1 line says `validateManifestStructure` refuses any variant key other than `when` and `required`, and that the `variants.optional` handling in `scan-skill-shape.ts` is deleted. Together these leave subroutine manifests unguarded.

- `validateManifestStructure` has one production caller, in `validate-handoff-schema.ts`, and it passes the manifest of the handoff's skill (`h.skill`). It never sees a subroutine manifest.
- The reader's report from the first round says the `scan-skill-shape.ts` walk that reads `variants[i].optional` is the one that covers subroutine files. I did not open that scope line myself.

So if the scan only stops reading the field, a subroutine manifest that keeps or regains `variants[].optional` is read by nothing, which is the report's original defect moved to subroutines. About 12 subroutine manifests carry the shape today.

Fix inside the same leaf: the scan's variant walk refuses a variant key other than `when` and `required`, instead of dropping the `optional` section silently. It is the same three lines as the validator's refusal, at the place that reads subroutine files.
