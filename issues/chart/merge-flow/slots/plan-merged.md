# Merged plan: framework merge flow, 2026-10-11

Sources: plan-A.md, plan-B.md, plan-C.md. Tags name the slots that wrote the line.

## Findings
- F1 Main is red in any fresh checkout. `resetTestSpecRoot` (paths.ts:319-322) deletes the test spec root instead of restoring it. validation-profile.test.ts then spawns the hook with the real checkout as project dir, and index.ts:238 `ensureSpecExists` writes `.spec/` there. Old worktrees already hold `.spec/` from seat hooks, so the guard only fires in a fresh checkout. (A,B,C; mechanism C, proved 3 of 3 in a fresh copy)
  - Local commit d78282a71 (08:22, not pushed) restores the root in validation-profile only. Nine other `resetTestSpecRoot` callers keep the same hazard. (C)
- F2 A browser probe with fixed sleeps fails under load. playback-probe.mjs:153-168 sleeps 600 ms and 1200 ms, then reports unknown. One flake costs a top rerun plus a 515 s base run. (A,B,C; mechanism C, B warns the cause is not yet proven)
- F3 A test fixture was committed by accident in ee556c1c2. The suite deletes it, and seats restore it by hand. d78282a71 removes it from git. (A,B,C; root cause C)
- F4 Every red costs 10-25 min. hooks:selftest runs 180 s with no parallelism, and test_changed repeats parity and contracts instead of calling the selector. (A,B,C; selftest C, selector B)
- F5 Repairs add new faulty proof code, so fix rounds reach 3. (B)

## Changes
- C1 Tests cannot leave their sandbox. Replace `resetTestSpecRoot` with a restore. The hook refuses to run when test mode is on and no test spec root is set. A test that reaches a real root then fails on its first spawn. (C, sensor idea A,B)
- C2 Checks fail on any write to the checkout. The root-state guard fails when `git status --porcelain` changes or new ignored entries appear, not only on the sentinel. check-scratch already adds the ignored part. (A,B)
- C3 The playback probe waits on the condition it already computes, with a bound, not on the clock. Keep unknown for real missing evidence. (C, B guard)
- C4 Faster gate. Run hooks:selftest with `--parallel` after check-scratch removes fixed temp names, and/or wire test_changed to the real selector. (C parallel, B selector, A measure first)
- C5 Repair rule: a proof must not write the expected output or keep scratch. (B) This belongs mostly in akrogon's check-issue skill, so it is out of scope here.

## Not doing (A,B,C)
- Retries, quarantine without a cause, or seeding `.spec` into fresh checkouts. Each one hides a defect.
- Removing or weakening the root-state guard.
- Any change to hold, base-run or check-issue. Those belong to akrogon red-base-wait.

## Forks
- Q1 C1 scope: fix all ten `resetTestSpecRoot` callers by sweep, or let the hook refusal name them on the first red. (C recommends refusal)
- Q2 C2: land the whole-checkout sensor inside check-scratch (already in merge) or as its own leaf after it. (A)
- Q3 C4: parallel selftest, selector wiring, both, or measure first. (A,B,C differ)
- Q4 Repair ownership: one small framework leaf first, then replay the blocked leaves. (B recommends)
