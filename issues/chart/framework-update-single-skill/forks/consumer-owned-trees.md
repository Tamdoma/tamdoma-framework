# Consumer-owned trees

## Question
Q3 · Does the merge keep the consumer's entire pre-update `issues/` and spec trees, or only resolve conflicts in them as today?

### Carries
- Lock: merge ref is `tamdomasource/release`; never `tamdomasource/main`; missing `release` halts.
- Lock: `issues/**` and spec conflicts resolve ours.
- Related: forks/commit-boundary.md.

## Findings
- (B) `.github/workflows/release-branch.yml:30-38` removes `issues/` from the release tree with main as a parent. A consumer that inherited unmodified issue files from an earlier main-based merge receives clean deletions that never appear in the conflict list, so conflict-only `ours` (admin-fetchmerge/SKILL.md:48-52) misses them. Git's default merge can overwrite ignored files (git-merge docs, `--no-overwrite-ignore`, read 2026-09-18). `ours`/`theirs` are index-stage selections for unmerged paths only (git-checkout docs).
- (B rebuttal) Restoring the pre-update tree preserves inherited framework issue records as well; the release tree carries no provenance to tell inherited from consumer-owned. Deleting inherited records needs a separate explicit decision and an identification rule.
- (A) The inherited-records case already had its manual cleanup (clinique-la-roya, 2026-09-18) and consumers created from `release` never inherit. Whole-tree preservation is the safe default; the only cost is that an existing consumer keeps stale inherited records until an operator deletes them by hand.

## Taken
2026-09-18 operator: `3a - the files need to be protected. Any more elegant way to do it?` Answer taken as A; mechanism narrowed after research (below), pending B check.

Mechanism (both, 2026-09-18, B check in slots/consumer-owned-trees-final-check-B.md): `.gitignore:3` ignores the spec tree and `origin/release` b8026b2b contains neither `.spec` nor `issues`. While the merge is paused, the runner runs `git checkout --no-overlay "$pre_merge_sha" -- issues` (B correction: plain overlay checkout would leave upstream-added files in place), so tracked deletions are restored and upstream additions removed; untracked files untouched; requires no mutable local changes under `issues/` before the update. The runner asserts the candidate merge changes nothing under the spec tree and halts otherwise, because gitignore does not protect already-tracked files. No merge driver, attributes or hook.
