# 2026-09-12 bun-only-lockfile: corrected claim survives in a sibling doc

## Case

The leaf replaced the false recovery claim `git merge --abort` restores the tree with `git reset --hard <pre_merge_sha>` in `admin-fetchmerge/SKILL.md` step 8. Plan D7 scoped `.claude/docs/commands.md` to only the artifact-count change (:72), leaving the same false claim on :73 ("failures remain abortable with `git merge --abort`"). Review A recorded it as a Nit (plan-scoped); review B recorded it as a Fix (the leaf exists to remove that claim, and the user-facing doc now contradicted the corrected skill). One repair round followed.

## Evidence

`commands.md` :73 kept the `merge --abort` wording through the initial diff; repair commit `b45cedec1` changed it to name `git reset --hard <pre_merge_sha>` per the skill's step 8.

## Learning

When a plan corrects a factual claim in one doc, grep sibling docs for the same claim before scoping the change list — a per-file scope that leaves the old wording elsewhere guarantees a review finding. The claim, not the file, is the unit of correction.

## 2026-11-24 family-image-prose

- Case. The extraction instructions corrected the description of a scalar template `media_path`. The batch repair instructions still describe the scalar as fanning out.
- Evidence. The `missing_slots` route injects `design-create-compositions/subroutines/targeted/missing-slots.md:46`. The existing inert-scalar test passed at `8cb0f14ee`, establishing that a scalar creates no member assignment. The route directs writers to use `by_page`, so the review recorded a Nit.
- Learning. Check targeted repair instructions when updating a behavior shared with the main flow. Repair instructions can give the correct action with a stale explanation.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Start from the changed behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue opens one doc page for the changed behavior; the sibling docs it does not open stay
