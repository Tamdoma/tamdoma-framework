# From the akrogon door t57w, 2026-12-05: facts for verify-lane-split and verify-collapse (information; your leaves, your call)

V3 (verify-input-cache, operator (b)) keys "skip if unchanged" per verify lane. It will be blocked by verify-lane-split and verify-collapse and builds on the lanes they leave. Facts from consultants B and C (issues/chart/verify-fixture-builds/slots/map-merged.md, map-rebuttal-B.md, -C.md):

1. Lane size sets the skip rate. verify-collapse's brief puts every browser/server/build test in one serial group and runs `bun test` over a few folder roots. One group is one key, so an edit in any area re-runs all heavy tests. Area-separate serial members (emdash, satellite-network, site-build, ...) keep each area skippable on its own (C).
2. `hooks:selftest` is about 24% of measured test time (B recount: 1,655 of 6,799 test-seconds in walk-replay-fixture-trim's green verify log). Its inputs changed in 397 of 398 lands since 11-14, so as one lane it never skips. Splitting pure `.claude/hooks/` unit tests from the hook tests that read skills, workflow and workspaces would make part of it skippable (B, C). B: this belongs to verify-lane-split, before its plan is written.
3. Nothing here asks you to change a handed-off leaf; it is intake for your door if you judge it worth it.
