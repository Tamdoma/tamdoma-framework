# 2026-09-12 bun-only-lockfile: corrected claim survives in a sibling doc

## Case

The leaf replaced the false recovery claim `git merge --abort` restores the tree with `git reset --hard <pre_merge_sha>` in `admin-fetchmerge/SKILL.md` step 8. Plan D7 scoped `.claude/docs/commands.md` to only the artifact-count change (:72), leaving the same false claim on :73 ("failures remain abortable with `git merge --abort`"). Review A recorded it as a Nit (plan-scoped); review B recorded it as a Fix (the leaf exists to remove that claim, and the user-facing doc now contradicted the corrected skill). One repair round followed.

## Evidence

`commands.md` :73 kept the `merge --abort` wording through the initial diff; repair commit `b45cedec1` changed it to name `git reset --hard <pre_merge_sha>` per the skill's step 8.

## Learning

When a plan corrects a factual claim in one doc, grep sibling docs for the same claim before scoping the change list — a per-file scope that leaves the old wording elsewhere guarantees a review finding. The claim, not the file, is the unit of correction.
