# Rebuttal C (disagreement only)

## F2 changes my ranking: yes

I demote my merge candidates (merged I5, I7) below I2 and I3. But F2 is overstated as "gone/fixed" in A and merged: the post window is 13 attempts in about 23 hours (2026-10-24T22 to 10-25T21, `merge-attempts.jsonl`), 2 of 15 merge verifies still went red, `fixture-flakes` merged at 20:04 on 10-24 (`log.jsonl`) yet solo reds still started at 20:40, 21:16 and 21:38 that evening. A cutoff placed after the last red cannot attribute the change to that leaf. Tier: practitioner. Current merge pool is unproven, neither 40% nor zero.

## X1. Both codings are window-bound; merged mislabels mine

B audited 24 merge-to-fix transitions since 10-23 (17 leaves, 62.5% no leaf cause). Those are 24 of 106 whole-window transitions, concentrated in the 10-23 and 10-24 flake wave (9 and 15 red attempts those days). My 84 were holders across the whole window, per-holder not per-transition, and my category was stale expectations, recordings and baselines plus some real defects, not "contract failures" as merged states. With zero bounces in the small post window, merged I7's pool is historical only. It should not be sized from my 62.

## X6. A is right, and it costs I7 more than a rename

Framework `akrogon config` `checks` holds only `cheap`, a fixed list in `package.json` (`framework:verify:cheap`). `test_changed` is not a configured check now, and `test-changed-shared-files` is already merged (`issues/closed/test-changed-breadth/`). So I7 needs either a new diff-selected check wired into config, or meta-tests added to cheap for every leaf, which is the cost shape my own R2 rejected. Tier: practitioner, `akrogon config` read 2026-10-26.

## X2. My I3 count of 40/78 was a keyword count; 17 is the proven floor

My 40 counted any reason mentioning a grant or rerun, including stops that also carried a criterion decision (`new-rules-pilot`, `review-profile-teeth` judge call) or an external flake (`cache-proof` workerd). A ceiling removes those stops only if the operator had pre-funded enough attempts, which is unprovable. B's 17 (homepage 19 minus the 2 upstream-contract decisions) is the only demonstrated set. Merged should not print 40 as a measured share. I3 stays, sized at 17 proven, more only as an offer the operator may decline.

## X3. I4 adds nothing; I withdraw it

B is right: chart `shapes.md` audit already "refuses a guessed wall-second or CPU-second cap" and requires a same-host measured baseline, and refuses criteria depending on machinery absent from the default branch. The cap failures in my pool (`playback-one-browser`, `render-fixture-once`) are rule-execution misses or predate enforcement, not a missing rule. Tier: practitioner, akrogon `chart-issues/assets/shapes.md`.

## X4. I5 withdrawn for now

Existing narrow-retry and known-red endings recovered both post-cutoff red verifies inside their attempts (B F3, verified in `verify-runs.jsonl`). My timeout-signature rule would let a red count as inconsistent without green proof of the same scope. No current pool justifies that risk.

## X5. I1 and I6 are both mis-sized in merged order

- I1 (B): B's own whole-window floor is 3 of 321 entries and about 4 minutes of A occupancy. Leading the candidate list with it misstates its size against a 20-50% bar. Keep it as a small conflict removal, last.
- I6 (mine): my enumeration-drift share came from 44 findings across the whole window. In the 5 post-cutoff handoffs, none is enumeration drift (2 prose, rest I2 class, per B). No current pool shown. Demote below I1 pending a recurrence.

## Missed pool in merged

Merged candidates all act after B finds Fixes. A's table shows review-to-repair on 253 of 265 leaves whole-window, still 9 of 13 post-cutoff, and repair-to-fix 5 of 13. I2 cuts only the second step. No surviving candidate raises first-pass implement yield, so merged should not imply its top set covers the largest remaining transition count.

## Top 3 after the merge

1. I2. B finishes missing proof on existing runners. Current pool (5 repair-to-fix post-cutoff), largest surviving handoff class. Claim handoffs removed, not time or cost, per B R8.
2. I3. Aggregate paid-run ceiling, sized at the 17 proven homepage stops, operator-set.
3. I1. Direct-review proof for documentation-only criteria. Small and current, minutes not percent.

I7, I5 and I4 are out of my top set until the next roughly 20 comparable leaves show the merge or cap pools again.
