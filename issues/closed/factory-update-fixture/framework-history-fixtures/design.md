# Design: framework-history-fixtures

## Binding decisions, verbatim

From `issues/chart/factory-update-fixture/forks/consumer-fixture-scope.md` `## Taken` (A's picks under full autopilot, 2026-11-24), with its correction:


A's picks under full autopilot, 2026-11-24, one round. Not operator words.

- Q1 (a). The live-tree fixtures (`project-wrangler`, `wrangler-removed`, `bun-pin-drop`, `transition-single`, `transition-five`, `history-read-count`, `history-read-parity`) move to `.claude/skills/admin-factory-update/test/framework-history/`; that folder joins `RELEASE_DROPS` in `scripts/release-build.ts`; `run-fixtures.ts` (import-free) also runs the `*.fixtures.ts` files in that folder when it exists. Consumers lose the old paths at their next update through the existing retirement walk; no migration code. Reason: 4a (the release shipping fixtures that cannot be valid in a consumer is the producer of the miss; removing them removes #864, the consumer-wrangler failure and the history-read consumer failures at once), 2a (one home: `RELEASE_DROPS`; the leaf deletes what it makes redundant), 3a (Q1 of test-portability flips for this class: see Findings). Rejected: (b) leaves the consumer-tree failures (C's wrangler-removed run) and keeps fixtures whose consumer run tests nothing of the consumer's update; (c) copies the updater's chain rule into the harness (B: it changed once, D4) or a marker test that markerless fetched consumers escape (C), and adds a guard where the producer can remove the cause. Dissent: none after rebuttal (B moved to (a)).
- Q2 (a). When `test/framework-history/` is absent, `run-fixtures.ts` prints one SKIP line naming the folder and counts it in its summary's skips, so an absent class is visible in a consumer and in a broken framework checkout alike. Reason: test-portability Q2's precedent of a represented SKIP (B M2). Rejected: (b) silent.
- Q3 (a). Moved history-read fixtures report SKIP naming `PRE_CHANGE_READER` when it is absent (one `requirePinned` in `history-read-harness.ts` `baseModule` or its callers), like the other moved fixtures do for their pins; `bun run test:factory-update-proofs` passes in an unfetched consumer shape (how `fixture-harness-proof.test.ts` stops needing `OLD_BASE` there is open for the plan). Reason: same class and lane, the goal's "passes in a consumer" (C 3A, B C4). Rejected: (b) leaves the same lane red in unfetched and pre-2026-11-21 consumers.
- Q4 (a) no structural guard. Reason: 2a (a test exists only as a done-criterion's proof) and 4a (the cause is removed at the producer); a future live-tree fixture placed under `test/` fails loudly in a consumer, as today. Rejected: (b) C's import check, a test for a hypothetical. Dissent: C proposed (b); B had no objection to it.

Binding avoidance mechanisms: SKIP names the absent folder (Q2); first-parent membership is not re-implemented anywhere (Q1); fixtures stay synthetic, nothing copied from a consumer (N1); `run-fixtures.ts` stays import-free (`run-fixtures-proof.test.ts` copies it alone).

```text
before                         after (consumer release)
admin-factory-update/test/     admin-factory-update/test/
  *.fixtures.ts (synthetic)      *.fixtures.ts (synthetic)
  project-wrangler...            (framework-history/ dropped
  wrangler-removed...             by RELEASE_DROPS)
  ...7 live-tree fixtures
```

Correction (A, 2026-11-24, after slots/final-check-B.md X1 and slots/final-check-C.md 1): Q2's SKIP line is printed but not counted in the summary's skips, so `run-fixtures-proof.test.ts`'s three exact summaries stay true and the count keeps meaning fixture files (B's exit 1). Rejected: C's resolution (an empty `framework-history/` in `buildScratch` plus a new case), more test change for the same visibility. The line's presence is a done-criterion of the leaf. The leaf review checks this correction. Leaf notes from C: `history-read-harness.ts` stays in `test/` (imported by `history-read-alone` and `history-read-refusals`, which do not move); `release-build.ts` `NOOP_LINE` stays unchanged (`release-strip.fixtures.ts` `builderCheck` asserts it verbatim).

Session signposts in force (issues/chart/factory-update-fixture/forks/signposts.md, verbatim copy of the original in issues/chart/satellite-batch-state/forks/signposts.md): 2a carried (one home per fact; a test exists only as a done-criterion's proof and the leaf deletes tests it makes redundant; a limit, timeout or wait raise is never a fix; new walks only, no migration code), 3a, 4a. Needs: none. N1 declined: every proof repo is synthetic, built from the framework's own tree in a temp dir; nothing is copied from a consumer repo.

Re-decided earlier decision: `issues/chart/mirrored-seeds-617-630/forks/test-portability.md` Q1 (2026-11-13) kept these fixtures running in consumers whose objects resolve; this leaf removes them from consumer releases. Its SKIP-on-absent-pin rule stays for the framework side (depth-1 clones), and its Q2 (`workflowStep` SKIP in installed consumers) is unchanged.

Standing design, installed at `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: criterion 1 is shown by real invocations of the repo's own scripts in temp consumer-shaped checkouts the implementer builds from the leaf head's release tree (temp repo setup inside the proof, not machinery), with the commands, shapes and logs kept through `akrogon run-check` and named in the implementation report; criteria 2 and 3 are the runner's own output on the framework checkout and on a depth-1 clone. No new test file is added for the move. The new runner behavior (the folder SKIP line) shows one deliberate break turning its proof red chosen by the plan and recorded in the report. Existing tests whose expectation the move makes false are corrected with the reason; none is deleted unless it covers only removed behavior. The fixtures' real npm registry installs stay as they are (free, anonymous). No mocked auth, no secret, no live write, no paid launch.

## Leaf architecture

Owned surfaces (all under `.claude/skills/admin-factory-update/`):
- `test/framework-history/` (new folder) holding the seven moved fixture files, with their relative imports fixed (`../fixture-harness`, `../history-read-harness` and the like). `WORKTREE_ROOT` keeps coming from `fixture-harness.ts`; any moved file that computes a path from `import.meta.dir` or `import.meta.url` is corrected.
- `scripts/release-build.ts` `RELEASE_DROPS` gains `.claude/skills/admin-factory-update/test/framework-history`. `NOOP_LINE` stays unchanged (`release-strip.fixtures.ts` `builderCheck` asserts it verbatim). The publish workflow, `publishFixtureRelease` and `transition-five`'s copied updater folder all read the constant, so they drop the folder too.
- `test/run-fixtures.ts`: stays import-free (`run-fixtures-proof.test.ts` copies it alone); runs `test/*.fixtures.ts` then `test/framework-history/*.fixtures.ts` when the folder exists; when it does not, prints one `SKIP framework-history: <reason>` style line, not counted in the summary.
- `test/history-read-harness.ts` stays in `test/` (also imported by `history-read-alone` and `history-read-refusals`, which do not move). Where `PRE_CHANGE_READER` is read (`baseModule`), a `requirePinned` check runs first so an absent commit throws `FixtureSkip`. Open for the plan: whether the check sits in `baseModule` or in the two moved callers, given `history-read-alone` and `history-read-refusals` also reach the harness.
- `test/fixture-harness-proof.test.ts`: stops needing `OLD_BASE` (its `cloneSharedFramework(dir, OLD_BASE)` case fails where the framework history is absent). Open for the plan: the means (a commit every checkout holds, or a temp repo); it stays at its path because `package.json` `test:factory-update-proofs` names it.
- `test/run-fixtures-proof.test.ts`: its three exact summaries stay true because the folder SKIP line is not counted; it may gain an assertion on the line only if that is the cheapest proof of criterion 1's line.
- Comments and the two `learnings/history/` notes that name the old paths: comments in moved files are updated; `learnings/` is under the repo root, not `issues/`, and its notes describe history, so they stay.

Consumers of changed state:
- `package.json` scripts `test:factory-update` (calls `run-fixtures.ts`) and `test:factory-update-proofs` (names the two proof files by path): unchanged.
- `.claude/skills/test-verify/test/spaced-checkout.test.ts` copies `test/fixture-harness.ts`, `test/release-publisher.ts`, `test/run-with-genesis.ts`: none moves.
- Consumer updates (C): the moved files' old paths are absent from the next release, so `run-factory-update.ts` `planUpdate` removes an unedited copy from an adopted (marker-backed) consumer through installed ownership; an edited copy is a local edit (exit 2, removed under `--overwrite`). Only a markerless consumer reaches the retired-path walk (`unresolvedRetired`), which keeps a locally edited retired path, still globbed from `test/`. No migration code (2a); this leaf does not change those rules. (A,C)
- Output (B): a consumer run prints two SKIP lines (`release-strip`'s workflow-shape line and the folder line), so criterion 1's proof matches the folder name, not a count of SKIP lines. (B)
- `skills:scan` and `biome lint` accept a nested folder under a skill's `test/` (B, leaf review E2: exit 0, `compliant=101 failures=0`).

Exclusions: no structural import guard (Q4). No change to `requirePinned`'s object-presence rule, to the updater's first-parent walk, or to the synthetic fixtures. `replay-consumer.ts` (not a `*.fixtures.ts` file, run only by `replay:factory-update`) is not moved.
