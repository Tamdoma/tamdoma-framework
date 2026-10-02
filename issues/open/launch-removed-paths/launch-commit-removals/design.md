# Design: launch-commit-removals

## Binding decisions, verbatim
From `issues/chart/launch-removed-paths/forks/commit-scope.md`, Taken, operator 2026-10-02 "go":
- Q1: commit the tracked `removed_paths` together with `written_paths`, membership checked against HEAD (B1), never the filesystem and never `git add -A`. A staged deletion halts launch loudly with `GITHUB_PUSH_FAILED` through the unchanged `commitExactFiles` (proof 3) and is recorded as a known limit in the leaf design. Reason: write-profile's deletion must reach the launched commit or the stale static page shadows the collection route. Foreclosed: appending every removed path, and filtering by filesystem existence.

From akrogon `issues/chart/failed-leaf-routing/forks/fix-routing.md`, Q2-A: a defect in merged work becomes a new fix leaf. `emdash-launch` stays merged, and its issue files are not edited.

Excluded: the #120 join route-status decision and the EmDash prep-compare work belong to other charts and do not apply here.

## Standing design
Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- No vanity tests. Criterion 1 is the real defect. Criterion 2 covers the receipt shapes the guard must handle, and the extra cases exist because older receipts lack `removed_paths`.
- Cheapest sufficient test: a real temporary Git repository with the real `commitExactFiles`. A fake commit helper would assert only the argument list and could not catch a Git failure on an untracked path. No live hub run. The U7 rerun in emdash-offer-join proves the deployed `/about`.
- A real bug fixed gets a fail-first test: criterion 1 fails on the current code.

## Leaf architecture
- Owned: `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (receipt parsing and the commit file list) and `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`.
- Interface: the commit file list is `written_paths` plus each `removed_paths` entry that exists in HEAD of the project root, for example via `git ls-tree -r --name-only HEAD -- <paths>`. Membership is checked against HEAD, not the index, so a deletion is never silently dropped (A,B). The query is a new optional `LaunchDeps` function owned in `launch-core.ts`, with a real git default, so existing tests that fake `commitExactFiles` can fake it too. The existing commit callback and the recorded call order stay unchanged (B). The list is deduplicated, as `commitExactFiles` already does.
- Known limit, not handled: a removal already staged (`git rm`) makes `commitExactFiles`' `git add -- <path>` fail with "pathspec did not match", so launch halts `GITHUB_PUSH_FAILED` loudly (repo-provision.ts:95-104) (B). Probe 2026-10-02, git 2.56.0: `git add`, `git add -A` and `git add -u` all exit 128 on a staged-deleted path, while `git commit --only` alone commits it. Launch's own flow leaves write-profile's deletions unstaged. Handling staged deletions would change the shared `commitExactFiles`, which is outside this leaf. (A; B asked for coverage, held as this limit.)
- Unchanged: `commitExactFiles` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts`. Recorded proof shows its `git add -- <paths>` and `git commit --only -- <paths>` already commit a tracked deletion and leave unrelated changes out (chart fork commit-scope, operation proof, git 2.56.0).
- Excluded: `export.ts` and the receipt format, write-profile, every file under `issues/`, and any live deploy.
