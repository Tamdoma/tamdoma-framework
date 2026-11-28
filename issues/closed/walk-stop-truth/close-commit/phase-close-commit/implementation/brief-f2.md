# Sub-brief F2: the close sweep commits both sides of a staged rename inside declared roots

## 1. Goal

`commitPhaseClose` in `.claude/hooks/infrastructure/step-commit.ts` (~line 600)
enumerates changed paths via `gitStatusPorcelain`, whose `parsePorcelainPath`
(`.claude/hooks/infrastructure/git-ops.ts` ~line 101) returns only the rename
destination from `R old -> new` lines. After an operator `git mv` inside a
declared root, the close commits the new path and leaves the source's staged
deletion behind.

## 2. Repo / worktree

Worktree: `/home/ivan/.akrogon/worktrees/framework/phase-close-commit-u6`
(detached HEAD `f81db8eb95`). Edit only this worktree. Install deps before
tests: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 3. Contract

Review finding F2 (leaf `review-B.md`): enumerate both in-root changes; keep
any changed path outside declared roots out of the commit.

- Rename with both sides under the roots: stage both (destination content and
  source deletion).
- Rename where only one side is under the roots: stage only the in-root side.
  Git may emit an `R` line even when only one side matches the pathspec —
  do not trust the pathspec alone; filter both sides with `isUnderRoots`
  (`.claude/hooks/infrastructure/step-baseline.ts:146`, already imported
  family in step-commit — check imports).

## 4. Change

Smallest correct fix. Suggested shape: add a `gitStatusRenameSources(paths)`
helper in `git-ops.ts` returning `GitResult<string[]>` of rename origin paths
(reuse the porcelain parse/quoting rules of `parsePorcelainPath`), then in
`commitPhaseClose` union the filtered origin paths into `toCommit` and add an
`isUnderRoots` filter on every enumerated path before staging (both lists),
so boundary moves never stage the outside side. Equivalent minimal designs
are acceptable; keep `gitStatusPorcelain`'s return contract unchanged for its
other callers.

## 5. Forbidden

- Write or edit no test file.
- Do not change `gitStatusPorcelain`'s signature or its other call sites'
  behavior.
- No changes outside `git-ops.ts` and `step-commit.ts`.
- `commitPhaseClose` must stay never-throwing.

## 6. Verify

Run only this, from the worktree root:

`bun test --isolate --timeout=30000 -t "R7" ./.claude/hooks/tests/phase-close-commit.test.ts`

R7 must pass (it is red now: `git status` shows `D  out-r/old.md` left behind;
the second half also checks the cross-root direction: the outside destination
`outside-r2/new.md` must stay uncommitted while the in-root deletion commits).
Then the full file:

`bun test --isolate --timeout=30000 ./.claude/hooks/tests/phase-close-commit.test.ts`

All tests must pass. Then `bun run hooks:typecheck` — clean.

## 7. Commit

One commit: `fix(phase-close): commit both sides of a staged rename under declared roots`. Commit only the product files.

## 8. Report

Return: commit sha, files changed, both test-run results, any deviation.
