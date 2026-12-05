# trim2-recovery, slot B (2026-12-06)

Agree with retiring, with two fixes.

- D1. The area leaf finds the 14 files only through "their reports". Its `design.md` lists none of them and no path. After the move, a planner looking in `test-trim/site-build-trim-2/` finds nothing, and I found no proof leaf agents read `ISSUE.md` (akrogon reads it for seats, `config.ts` `indexSlots`). Fix: keep the `ISSUE.md` line, and add a CHART pending step that the area plan names the 14 files before it is accepted.
- D2. The proposal leaves akrogon's worktree, branch `site-build-trim-2` and seat t5gb. Remove them as the earlier retirements did (cut-rule 2026-12-05).
