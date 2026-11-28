# Final-shape check B: factory-update-fixture, consumer-fixture-scope, round 1

Slot B, 2026-11-24. Read: `forks/consumer-fixture-scope.md` `## Findings` (A E2 line) and `## Taken`. One `git grep` run, no fixture runs.

## Conflict

- X1. Q2's count conflicts with `run-fixtures-proof.test.ts`. That test copies `run-fixtures.ts` alone into a temp folder that has no `framework-history/` (its `copyFileSync(RUNNER_SOURCE, ...)` setup), then asserts three exact summaries: "1 passed, 1 skipped, 0 failed", "1 passed, 0 skipped, 1 failed" and "1 passed, 0 skipped, 0 failed". If the absent folder counts as a skip, each summary gains one skip and all three assertions fail. The Taken does not name this test as changing.
  - Exit 1: print the SKIP line naming the folder and do not count it. No assertion changes, and the count keeps meaning fixture files. My rebuttal M2 asked for the line only.
  - Exit 2: keep the count and have the leaf update the three expected strings. The existing skip case then reads "2 skipped" and no longer tells a fixture skip from the folder skip by count alone.

## No conflict found

- Additions 1, 3, 4, 5, 6: none against the code I read or the locks.
- My rebuttal M4 is closed. `RELEASE_DROPS` has two users outside `issues/`: `release-build.ts` `buildReleaseCommit` and `fixture-harness.ts` `publishFixtureRelease`. No test asserts the list through the constant. A folder path drops like `issues` does (`git rm -rq --cached --ignore-unmatch`).
- Nothing outside the seven fixtures names their paths, except one comment in `wrangler-removed.fixtures.ts` and two `learnings/history/` notes. `package.json` does not name them.

## Not checked

- Whether `skills:scan` accepts a nested folder under a skill's `test/`. `project-wrangler` C6 runs `skills:scan` on the leaf head, so the leaf's own run answers it.
