# publishRelease reads refs/heads/main, not the checkout

**Date:** 2026-11-18
**Leaf:** pages-wrangler-home (plan.synthesis)
**Evidence:** `check wrangler-removed` and `check wrangler-removed2` under `issues/open/pages-wrangler-home/pages-wrangler-home/implementation/`.

## Case

`wrangler-removed.fixtures.ts` needed the installed release built from an older main-line commit (`9646c4ba8`, the #590 pin) so the consumer's installed tree and HEAD both declared `wrangler: 4.54.0`.

First attempt: `cloneSharedFramework(frameworkDir, "HEAD")` then `git checkout PIN_COMMIT` then `publishRelease(frameworkDir)`. The run failed inside `buildReleaseCommit`: `git rm` on `issues/` tried to remove files whose checkout was still the leaf head's — because `buildReleaseCommit` `read-tree`s `main` (`release-build.ts`: `ref: "main"` in `publishRelease`), and the working-tree checkout at an older commit left the index/drop step inconsistent.

Second attempt: `git branch -f main PIN_COMMIT` — refused: `fatal: cannot force update the branch 'main' used by worktree at <frameworkDir>`. A checked-out branch cannot be force-updated.

Working form: detach first (`checkout --detach PIN_COMMIT`), `update-ref refs/heads/main PIN_COMMIT`, `publishRelease`, restore `update-ref refs/heads/main <leafHead>`, `checkout main`, then `publishFixtureRelease`. `--check` on the consumer then produced the intended preview (`shared: package.json keys taken=… kept=dep.wrangler …`).

## Abstract learning

`publishRelease`/`publishFixtureRelease` build the release from `refs/heads/main`, not from HEAD or the working tree. Any fixture needing a release of a non-HEAD commit must move the `main` ref — via `checkout --detach` + `git update-ref` since `branch -f` refuses a checked-out branch — publish, then restore `main` before building the incoming release. The failure surfaces one call late as an unrelated `git rm` error inside the release builder.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/971

Applied 2026-12-02 by .claude/skills/admin-factory-update/test/release-publisher.ts:14: `publishRelease` passes `ref: "HEAD"` to `buildReleaseCommit`, so the release always builds the checkout and no fixture ever moves `main`.
