# Leaf review B: factory-update-fixture, framework-history-fixtures

Slot B, 2026-11-24. Read whole: the five draft files. Read by section: `forks/consumer-fixture-scope.md` `## Taken` (the dated correction). Runs: framework 5351fc6f3f, bun 1.4.5, one synthetic scratch built from `git archive HEAD`, removed.

## Disagreements

None.

## Correction check (SKIP line printed, not counted)

No conflict with code.

- `run-fixtures-proof.test.ts` checks output with `toContain` only and has no negative output assertion. An extra line leaves its three summaries and its sentinel order true.
- The suite already prints an uncounted SKIP line. `release-strip.fixtures.ts` prints `SKIP workflow-shape: installed consumer: ...` while the summary reads `0 skipped` (run below).
- One caution for the plan. A consumer's output therefore holds two SKIP lines. Criterion 1's proof must match the folder name, not the number of SKIP lines.

## Evidence that closes open points

- E1. `readiness.yaml` proof 2 limits ("one shape holding the framework's objects", 1 failed from a symlinked `node_modules`). I ran criterion 1's shape both ways: release tree without `issues/` and the workflow file, the seven fixtures absent, `.claude/installed-release` present, `devDependencies.wrangler` `^4.125.0`, `node_modules` a real directory, one parentless commit.
  - No framework objects: `bun run test:factory-update` exit 0, `58 passed, 0 skipped, 0 failed`. `bun run test:factory-update-proofs` exit 1, one failure, `cloneSharedFramework(dir, OLD_BASE)` ("unable to read tree 5234db46..."). That is the one case the leaf owns.
  - Objects fetched as `tamdomasource` (OLD_BASE present, not an ancestor of HEAD): suite exit 0, `58 passed, 0 skipped, 0 failed`. Proofs exit 0, 9 pass.
  - Both runs left `git status` clean.
- E2. `skills:scan` on a nested folder. The design's claim holds: `project-wrangler.fixtures.ts` runs `skills:scan` and `lint` in `frameworkDir`, the scratch checkout of HEAD, which keeps the folder. Checked directly too: with `test/framework-history/transition-single.fixtures.ts` added to the scratch, `bun run skills:scan` exit 0 with an unchanged summary (`compliant=101 failures=0`), and `biome lint` on the folder exit 0. This closes my final-check "Not checked".
- E3. Retirement of the old paths (my rebuttal M3) gets a run inside criterion 2. `git ls-tree 16d679d8` holds `transition-single` and `transition-five` at their old paths, and `bun-pin-drop.fixtures.ts` updates a consumer from that release and calls `assertOwnedMatchesRelease`. Read, not run: I did not check that its `owned` list covers the `test/` folder.
- E4. `transition-five`'s copied live folder. It and `transition-single` compare the consumer against the release (`assertOwnedMatchesRelease(consumerDir, releaseSha, owned)`), not against the live folder. The dropped folder cannot make them fail.
- E5. The fixtures staying in `test/` that touch release helpers (nine files) use `publishRelease` on repos they build themselves. None calls `cloneSharedFramework`, `publishFixtureRelease` or `requirePinned`. The "synthetic" label in the design holds.

## Not checked

- The moved layout itself. No fixture was run from `test/framework-history/`.
- Depth-1 behaviour of `transition-single`, `transition-five`, `wrangler-removed` and `bun-pin-drop` in this session. My map run covered `project-wrangler` (SKIP) and the two history-read fixtures (FAIL).
