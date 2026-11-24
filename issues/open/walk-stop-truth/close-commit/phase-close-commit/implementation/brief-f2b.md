# Sub-brief F2 round 2: raw-path enumeration for the close sweep

## 1. Goal

`commitPhaseClose` (`.claude/hooks/infrastructure/step-commit.ts`) currently
combines `gitStatusPorcelain` and `gitStatusIndexAbsent`
(`.claude/hooks/infrastructure/git-ops.ts`). The index-absent parser assumes
rename origins are JSON-decodable; with Git's default C-quoting a non-ASCII
name arrives as octal escapes (`"out/caf\303\251.md"`), the parsed garbage
path makes `git commit --only` fail, and the whole close commit aborts.

## 2. Repo / worktree

Worktree: `/home/ivan/.akrogon/worktrees/framework/phase-close-commit-u7`
(detached HEAD `7faaf4c354`). Edit only this worktree. Install deps:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 3. Contract

Review-B round-2 F2: use raw paths for both sides — suggested: one
NUL-delimited `git status --porcelain -z -uall --no-renames` read, so a
staged rename surfaces as independent `D ` and `A ` entries and no quoting
parser is needed. Keep:

- `isUnderRoots` filtering on every enumerated path (outside paths never
  stage or commit).
- Index-absent paths (staged deletions) go to `commit --only`, never to
  `git add` (add rejects them: exit 128 "did not match any files").
- Worktree-deleted tracked paths: must still be swept — check what `git add`
  does with them (git add on a worktree-deleted file stages the deletion in
  git >= 2.0; verify empirically) and route them accordingly.
- `commitPhaseClose` stays never-throwing; `gitStatusPorcelain` and its other
  callers unchanged.
- Remove `gitStatusIndexAbsent`/`parsePorcelainIndexAbsent` if the new read
  replaces them — they have one caller.

## 4. Change

Replace the two enumerations in `commitPhaseClose` with the single raw read
(you may add a new exported helper in `git-ops.ts`, e.g.
`gitStatusRawPaths`, returning entries with their XY codes or a classified
shape so the caller can split stage-vs-commit-only). Filter every path with
`isUnderRoots`. Preserve the existing guards (enabled config, duplicate key,
empty roots, nothing-changed, subject, `tryMarkStepCommitted`).

## 5. Forbidden

- Write or edit no test file.
- Do not touch `commitStepOutputs`, `gitStatusPorcelain`'s behavior, or
  baseline/freeze machinery.
- Only `git-ops.ts` and `step-commit.ts` change.

## 6. Verify

`bun test --isolate --timeout=30000 -t "R7|R9" ./.claude/hooks/tests/phase-close-commit.test.ts`

R9 is red now (mojibake pathspec aborts the commit); R7 covers ASCII rename
both directions. Both must pass. Then the full file, then `bun run
hooks:typecheck` — all clean.

## 7. Commit

One commit: `fix(phase-close): enumerate the close sweep from raw NUL-delimited status`. Product files only.

## 8. Report

Return: commit sha, files changed, test results, empirical answer on
worktree-deleted files (does `git add` stage them or do they need
commit-only?), any deviation.
