# Brief 3, round 2: rerun the live landing cases after the prep fix

This revises `brief-3.md` in the same folder. Every section of brief-3 still holds except where this file says otherwise.

## What changed since round 1

- Round 1 mismatch: the `neutral` copy-prep child skipped `prep/section-sequence-planner` and claimed it was not in the route. Evidence is kept in `implementation/u3-round1-neutral/`.
- Code fix `f9e7f11a7` (A, on the lane):
  - Routes `default` and `prep` now list `section-sequence-planner` before `trust-signal-planner`, which matches the dependency.
  - SKILL.md Step 3 names all four prep subroutines and their output files in order.
- Your driver `668eac38b` was landed on the lane as `272f60f5f`.

## Worktree and HEAD

`/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/landing-writing-brief-u3`, a fresh worktree detached at lane HEAD `272f60f5f`. It holds U1, U2, the fix and your driver. Round 1's untracked recordings are gone.

## Steps

1. Run `bun install` as in brief-3 step 1. The origin/main spine-file check was done in round 1 (absent) and needs no repeat.
2. Run all three cases once on this commit, in order `stop`, `neutral`, `happy`. The fix is a code change, so this rerun is inside the grant bound. Keep every recording on source revision `272f60f5f` by moving finished recordings aside to your scratchpad while the next case runs, then moving them back, as in round 1.
3. Then continue with brief-3 steps 4-6 (criteria 6-11) and commit the tests and recordings as one commit, `test(landing): record and replay client-voice landing runs`, with no co-author line.
4. A new writer defect means you stop and return a mismatch with the evidence, as before. Clean up per criterion 10 either way.

## Report

Use brief-3 section 8. Add the per-session table (wall time, `total_cost_usd`, child model and effort, return text) for all round-2 sessions.
