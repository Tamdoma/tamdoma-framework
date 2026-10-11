# Gate speed merged notes, 2026-10-11

## Measured (B,C, logs under /tmp/akrogon-1000/recording-consumers-ae8dc99fbced)
- hooks:selftest 172-235 s over 8 runs, it is almost all of the fast stage (180-250 s). Cheap checks about 8 s. (B,C)
- core 296-327 s, set by test:cf-workers-deploy (296-313 s). Nothing else in core is within 150 s of it. (C)
- Leaf checks parity, contracts, test, test_changed are about 1.2 s each. (C) So A's "duplicate checks" cost about 3 s, not worth a change.
- Base plus top run of one red: about 744 s of stage time. (B)

## Q1 Cut the cost of one red
- O1 `--parallel=N` on hooks:selftest after check-scratch merges, N below core count, picked from one `--timings` run. Target under 60 s. (C; B with "adopt only if the full aggregate gets faster without shared-state failures")
- O2 Wire test_changed to the selector. Rejected for speed (B,C): the selector picks core scripts and runs them in sequence, so it adds time. Its value is coverage, a different question. A's pick withdrawn.
- O3 Measure first as its own step. Rejected as a separate step (C): the measurements exist except the parallel wall, which the leaf measures. B keeps a measured adoption gate inside the leaf. (B,C agree on measuring inside the leaf)

## Q2 Move playback-probe.test.ts to core
- Yes (A,B,C). It is the only browser launch in the fast lane. Fast loses 15.6-19.8 s, and leaf checks lose their browser dependency. (B,C)
- C adds: page-measure.mjs:346-355 calls `process.exit(3)` when no browser launches. Attempt 7d0af76f lost two 101 s runs and 99 of 235 selftest files never ran. The moved test fails alone with the reason instead of killing its process. (C)
- Cost: a playback red now shows after fast. (B) It needs a typecheck home once out of .claude/hooks/tests. (C)

## Raised
- test:cf-workers-deploy alone sets the core wall (313 s, a 40 s single test). Separate question. (C)
- Attempt records could carry each check's wall and pass/skip/fail counts. (C)
- Browser binary comes from PATH, config env does not declare CHROME_PATH. One line for akrogon. (C)
