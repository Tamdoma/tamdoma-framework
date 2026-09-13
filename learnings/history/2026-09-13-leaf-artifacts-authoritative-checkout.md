# Leaf artifacts belong to the registered checkout, not the worktree

## Case

mockup-coverage-library (2026-09-13): plan.md and implementation/ were written under the worktree's `issues/open/...` path. `akrogon phase ... implement` failed `requireClean` on the untracked files, so they were committed. At `implement → check.review`, `requireCodeOnly` rejected the branch: "Issue files on leaf branch belong to <repo>/issues".

## Evidence

- `requireClean` runs `git status --porcelain` on the worktree — any uncommitted artifact blocks transition.
- `requireCodeOnly` runs `git diff --name-only <target>...HEAD -- issues` — any issues/ path on the leaf branch blocks transition.
- Fix: copy artifacts to `<repo-root>/issues/open/<group>/<slug>/`, reset the branch to code-only (`git rebase --onto <base> <plan-commit>`), delete the worktree issues/ copies.

## Learning

Write plan.md, implementation/*, review-*.md directly to the authoritative leaf directory in the registered checkout (`<repo>/issues/open/...`). The worktree's issues/ tree is a snapshot; artifacts placed there can only be committed (blocking requireCodeOnly later) or deleted.
