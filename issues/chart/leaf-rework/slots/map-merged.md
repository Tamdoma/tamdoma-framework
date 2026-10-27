# Merged map: fix rounds and failed leaves

Sources: slots/map-A.md, map-B.md, map-C.md. Tags name the slots whose own lines support each claim.

## Agreed facts

- F1. Since 10-14: 265 merged, 321 check.fix entries (185 from check.repair, 106 from merge, 30 from failed), 78 failed stops over 37 leaves. All 37 failed leaves later merged. (A,B,C)
- F2. Merge bounces are gone since the fixture-flakes fix (2026-10-24T22): 13 of 13 merge attempts merged (A recount of `merge-attempts.jsonl`), 0 merge→check.fix, 2 of 15 merge verifies red but recovered within the attempt. (A,B)
- F3. B's repair hands work to A mostly for proof, not product: expectation corrections about 40-45%, missing case/capture/recording on existing runners about 35-40%. The check-issue skill reserves both for A. (B,C)
- F4. homepage-chain-recording is 19 of 78 failed stops, and the leaves with paid or live proof dominate the failed pool. (B,C)
- F5. The fix bar is not the problem: 1 false positive in 44 sampled Fix findings, real defects found. Locked by realistic-fix-bar and reviewer-repair. (B,C)

## Candidates

- I1. Documentation-only criteria get a direct-review proof at plan time instead of a prose test that review later rejects. 2 of 5 post-fix handoffs, a few minutes each. (B)
- I2. B finishes missing proof (case, capture, recording) on an existing, unmodified runner in check.repair. A keeps expectation changes and new machinery. 10/29 (B) to ~40% of 25 (C) recent handoffs. Reopens part of the reviewer-repair lock. (B,C)
- I3. Paid/live proof grant as a total dollar plus attempt ceiling instead of one stop per run. Ceiling 17/78 stops (B) or 40/78 (C). Contract wording only. (B,C)
- I4. Numeric caps quote a measured base value at plan time. (C)
- I5. Isolated rerun of red units before a solo merge goes red. (C)
- I6. Structured cross-checks for catalogs, enums and counts in cheap. (C)
- I7. Map merge-only meta-tests into leaf-scope selection when a diff touches their inputs. (C)

## Disagreements for rebuttal

- X1. Merge-red cause: C codes about 62 of 84 solo-red holders as leaf-caused contract failures. B codes 15 of 24 since 10-23 as having no demonstrated leaf cause. With 0 red attempts post-fix, is I7's pool current at all? (B vs C, A)
- X2. I3 size: B counts 17 of 78, C 40 of 78. Which stops would one ceiling grant actually have removed? (B vs C)
- X3. I4: B says chart preflight already refuses guessed wall/CPU caps (R6). Does I4 add anything? (B vs C)
- X4. I5: B says existing narrow retry and known-red rules cover this (R2), and post-fix there are no bounces. (B vs C)
- X5. I1 and I6: each raised by one slot only.
- X6. Leaf checks run only `cheap` (framework akrogon config `checks`), not test_changed. I7's "extend test_changed" needs a different hook point. test-changed-shared-files is already merged. (A)
