# Brief: lane-orphan-check

## What
Close the lane-verb gap in `.claude/hooks/scripts/scan-skill-shape.ts`. Today `checkCrossSkillLane` skips any line with no `Run|Invoke|Delegate|Dispatch|Spawn` + backticked skill name (`:594-595`). If a rewrite changes "Invoke `x`" to "Call `x`", the lane sentence stays but the scan no longer checks it, and nothing fails. After this leaf, a lane sentence with no recognised directive next to it is a blocking finding. The leaf also exports a per-skill list of cross-skill calls for the rewrite proof harness.

## Why
Four skills carry the lane sentence in SKILL.md today, each after `Invoke`: admin-satellite-decommission (`SKILL.md:38`), admin-satellite-decommission-abort (`:36`), admin-satellite-decommission-stage2 (`:33`), admin-satellite-status (`:38`). Their rewrites must not be able to drop the lane check by rewording a verb. meta-create-skill holds the sentence only as taught text in `kit/orchestration.md:3` and two kit templates. That is not a runtime call, the scanner does not read it, and its rows belong to that skill's register (B,C).

## Done-criteria
1. A SKILL.md whose lane sentence (`CROSS_SKILL_LANE_SENTENCE`, `scan-skill-shape.ts:155`) lies inside no recognised directive's checked span (`:601-607`), outside fenced code, gets a blocking finding and a failing scanner exit. Shown by a test that fails before the fix and passes after. (C)
2. Today's skills produce no new scanner finding (scanner JSON on the current tree, compared before and after the change).
3. An exported function returns, for one skill at a given root, every cross-skill call in its SKILL.md: source skill, target skill, file, the directive verb or `orphan`, and the call arguments (the text between the target name and the lane sentence, for example: with action `stage_1`). It finds a call from the lane sentence even when the verb is not one of the five. Shown by a test with one recognised call, one reworded call, and one call whose action changes from `stage_1` to `stage_2`. (B)
