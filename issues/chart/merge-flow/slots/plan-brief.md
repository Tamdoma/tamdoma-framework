# Plan brief: framework merge flow, 2026-10-11

Scope: framework repo only. akrogon code (hold, held.yaml, base-run, guard verb, check-issue skill) is handled by the akrogon chart (akrogon issues/chart/red-base-wait). Do not plan changes there. You may name what framework needs from it in one line.

## Problem
No framework merge from 18:34 on 10-10 to now. Evidence (read these, inspect code yourself):
- issues/merge-attempts.jsonl last 3 lines.
- issues/open/worktree-isolation/recording-consumers/review-B.md lines 155-205: top failed on a flaky playback test (.claude/hooks/tests/playback-probe.test.ts, passed on base). Base run in a fresh detached checkout then failed the root-state guard: ".spec/orchestrator/state.md was absent and was materialized". Base caa617ec9 has the same code as 35bd4ce02, which merged green at 18:34 (only issues/ and learnings/ differ). So the base red was false, and it set a repo-wide hold that stood all night.
- issues/open/worktree-isolation/copyfile-install/review-B.md lines 102-114: failed↔check.fix cycle from the ancestor guard firing on nested worktrees (now moved to ~/.akrogon/worktrees, config committed 57a819f31).
- root-influence/review-B.md line 73 and recording-consumers line 149: the full suite deletes tracked .claude/skills/test-bsf-scripts-batch/SKILL.md (batch-scripts.test.ts:34-45), so every seat restores it by hand before merge.
- Fix rounds: check-scratch 3, formspark-build-wiring 3. Merge attempts take 10-25 min each (framework:verify core alone 327 s).

A's draft findings (do not anchor on them, verify or reject):
- S1 root-state guard result depends on where it runs (fresh checkout vs worktree).
- S2 flaky tests start base comparisons.
- S3 tests mutate tracked files.
- R3 fix-round churn: each repair adds surface for the next review.
- Slow verify makes every red expensive and the queue long.

## Task
Write an independent plan, without reading the other slot's file, to issues/chart/merge-flow/slots/plan-<your slot>.md:
1. Your own stock/flow/loop findings for the framework side, each with file:line evidence.
2. The smallest set of framework changes that removes each failure class (not one case). Prefer deleting fragile parts over guarding them. For each: what it removes, what it could break later, and a sensor that would show it worked.
3. What you would not do, and why.
4. Open forks the operator must decide.
Keep it short and plain. Do not edit code or any other file.
