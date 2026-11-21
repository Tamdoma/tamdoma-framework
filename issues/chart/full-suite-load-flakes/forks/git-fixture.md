# Git fixture: step-commit cascade

## Question

1. How does step-commit.test.ts stop a background git child from recreating `.git` while the forced-failure case has it renamed away?
   - 1a (recommended) the temp repo disables git's background work at init; the forced-failure case keeps its rename.
   - 1b also give the forced-failure case its own throwaway repo.
   - 1c retry the rename (guards the symptom).

### Carries

Signposts 3a (fix where the wrong state is created), 4a, 5a. Merge-gate load-flakes Taken 2026-10-10 (operator): proof is the failure reproduced then passing, or the failing path removed plus an equivalence test; retries foreclosed.

## Findings

- better-than-training · issues/closed/underscore-deliverable-names/evidence.tar.zst, check-verify-1795100649628-1942607.log:11086-11149, read 2026-11-19 · restore `renameSync(.git.bak, .git)` throws ENOTEMPTY in 5 ms, then four cases fail with `not a git repository` · the cascade has one root, so one fix (A,B,C).
- better-than-training · B GIT_TRACE2 run 2026-11-19 18:22 on git 2.56.1 · every fixture commit runs `git maintenance run --auto --no-quiet --detach`; the first spawns `git repack -d -l --cruft --write-midx` · names the writer (B). C counted 28 loose objects in one fan-out dir after the fixture's `git add .` of ~5,400 files (C).
- B D5: a second repo for the forced case needs a repoRoot rebind (step-commit.test.ts binds CLAUDE_PROJECT_DIR once) and cache invalidations; not needed once no background git runs.
- B D6: the done-criterion must observe the trace (no detached child), not config keys.
- Final-shape check: slots/final-shape.md, final-check-B.md, final-check-C.md.

## Taken

A's pick under full autopilot (not operator words), 2026-11-19: 1a. The test's temp repo disables git's background work at init (auto maintenance and auto gc), so no detached git child writes into the gitdir. The forced-failure case keeps its rename. Done-criterion observes the trace: with GIT_TRACE2 on over the file's run, the fixture's commits start no detached maintenance, gc or repack child at head, and do at base; the five named cases pass at head.
Reason: removes the racing writer at the point it is created (signpost 3a); one setting, no new repo plumbing (B D5).
Rejected: 1b (needs a repoRoot rebind and cache invalidations for no remaining race, B D5); 1c (retries foreclosed 2026-10-10, guards the symptom).
Standing dissent: none. C originally proposed 1b plus a smaller initial commit and accepted 1a at the final check.
