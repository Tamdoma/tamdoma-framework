# Plan A: framework merge flow, 2026-10-11

## Findings
- F1 Hidden state decides the verdict. Every leaf worktree holds `.spec/orchestrator/state.md` (seat sessions or earlier runs created it). A fresh checkout does not. run-with-root-state-guard.ts:55-69 fails when the file appears during the run. So the same code passes in an old worktree and fails in a fresh one. Base caa617ec9 equals green 35bd4ce02 in code. The red is a real main defect (something in framework:verify writes the root sentinel) hidden by old worktrees, and it was judged against a leaf that hid it.
- F2 Tests write the checkout. batch-scripts.test.ts:34-45 deletes tracked `.claude/skills/test-bsf-scripts-batch/SKILL.md` every full run. Seats restore it by hand. Same class as F1: a test writes outside its own temp root.
- F3 A flake starts the costly path. playback-probe.test.ts failed on top, passed on base. One timing flake costs a 15-25 min base run and, under the hold, the whole queue.
- F4 Slow verify multiplies every red. One merge attempt is 10-25 min (core 327 s). Each red, retry and base run pays it again.

## Changes
- C1 Find and fix the root sentinel writer, then make the guard check the whole class: fail when the run changes anything in the checkout outside node_modules (tracked diff via `git status --porcelain`, plus new ignored entries, which check-scratch already adds). Removes F1 and F2 for all tests. Could break: tests that today write the checkout go red at once, so land with their fixes. Sensor: framework:verify green in a fresh checkout and `git status --porcelain` empty after.
- C2 Fix batch-scripts.test.ts to use a mkdtemp worker dir. Removes the hand restore. Sensor: C1.
- C3 Make playback-probe deterministic or move real-browser timing tests out of the merge gate into a non-gating suite. Fork Q2.
- C4 No verify speed work now. Measure first: per-script wall time is already logged by run-verify-stages. Fork Q3.

## Not doing
- Retries of failed tests inside verify. A retry turns a flake into a hidden green and hides real races.
- Seeding state.md in fresh checkouts. That hides F1 instead of removing it.

## Forks
- Q1 Should C1 land as part of check-scratch (already in merge, same guard) or as its own leaf after it?
- Q2 Flaky real-browser tests: fix each one, or move them out of the merge gate?
- Q3 Is merge time worth a leaf now, or only after C1-C3 show what remains?
