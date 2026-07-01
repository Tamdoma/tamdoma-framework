# Gather Change Proof

Build the only proof set the changelog may use.

1. In `git-workspace` mode, observe real changed files with git status and diff.
2. In `provided-file-list` mode, confirm every file exists.
3. When the workspace is under git, reject listed paths that are not changed.
4. Return normalized repo-relative paths.

Script owner: `scripts/reconcile.ts`.
