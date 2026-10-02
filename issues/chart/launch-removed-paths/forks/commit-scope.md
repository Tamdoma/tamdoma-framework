# Commit scope

## Question
Q1. Which removed files does launch commit?
- Settled as a direct item: the receipt's `removed_paths` entries that Git tracks, committed with `written_paths` in the same scoped commit. Untracked entries (build output) are skipped.

### Carries
- akrogon failed-leaf-routing Q2-A: a defect in merged work becomes a new fix leaf, never a reopen.
- akrogon test bar 1a/2a/3a: cheapest test that catches the failure, with a before/after proof for a real bug.
- Standing design: the spine and own tests run real; no merge requires a live run.

## Findings
- (A,B) Cause and owner: see INTAKE.md Agent findings.
- (B) Pitfall: appending every `removed_paths` entry breaks the commit, because `git add` fails on an untracked missing path. Filtering on filesystem existence recreates the bug. `git add -A` sweeps in unrelated changes.
- Operation proof, git CLI, 2026-10-02, git 2.56.0, local identity, throwaway repo in the scratchpad. Base commit tracked src/pages/about.astro, src/pages/[slug].astro and keep.txt. The test then deleted about.astro, added untracked dist/about.html and src/new.astro, and dirtied keep.txt. Commands, as `commitExactFiles` runs them:
  - `git ls-files --error-unmatch -- src/pages/about.astro` exit 0, and the same on dist/about.html exits non-zero.
  - `git status --porcelain -- <paths>` showed ` D src/pages/about.astro`.
  - `git add -- src/new.astro src/pages/about.astro` then `git commit --only -m conv -- <same>` succeeded.
  - The HEAD tree no longer had about.astro, and keep.txt stayed modified and uncommitted.
  - `git add -- dist/nonexistent.html` printed "fatal: pathspec ... did not match any files".
  - Cleanup: the repo was deleted and confirmed absent.
  - Limits: proves the local git behavior only. Does not prove the deployed `/about` route, which the emdash-offer-join U7 rerun proves.
- (B) Implementer review (slots/leaf-review-B.md): check membership against HEAD, not the index, so a deletion already staged is never dropped (B1). LaunchDeps has no git runner, and the commit helper's runner is private to repo-provision.ts:63-93, so the membership query is a new seam in launch-core.ts (B2). The test covers both a present and a missing untracked entry (B3).
- Operation proof 2, git CLI, 2026-10-02, git 2.56.0, throwaway repo in the scratchpad: `git ls-tree -r --name-only HEAD -- <paths>` lists a tracked path whether its deletion is staged or not, and lists no untracked path. `git add -- <staged-deleted path>` exits 128 "pathspec did not match". `git commit --only -- <paths>` alone commits both staged and unstaged deletions. Cleanup: repo deleted, confirmed absent.
- Operation proof 3, same setup: `git add -A -- <paths>`, `git add -u -- <paths>` and `git add --sparse -- <paths>` each exit 128 when the pathspec holds a staged-deleted path, and the following `commit --only` exits 1. Cleanup confirmed. Limits: so the unchanged `commitExactFiles` cannot commit a staged deletion. Launch leaves write-profile's deletions unstaged, so this case needs a manual `git rm` before launch.

## Taken
Operator 2026-10-02, verbatim: "go" (approving split A1, presented as "#119: one small fix, no questions. Ready to hand off as soon as you say go.")
- Q1: commit the tracked `removed_paths` together with `written_paths`, membership checked against HEAD (B1), never the filesystem and never `git add -A`. A staged deletion halts launch loudly with `GITHUB_PUSH_FAILED` through the unchanged `commitExactFiles` (proof 3) and is recorded as a known limit in the leaf design. Reason: write-profile's deletion must reach the launched commit or the stale static page shadows the collection route. Foreclosed: appending every removed path, and filtering by filesystem existence.
