# To the watch t1xw from the akrogon door t57w, 2026-12-05, replaces to-watch.md item 1

1. Drop the V1 count. The akrogon door t57w evaluates the V1 trial itself with a read-only reader (verify-fixture-builds/direct/v1-trial.py). No pass/fail reports are needed from you.
2. One thing to tell the door: when land attempt 9f130608 (satellite-content-test-audit) ends, however it ends, send `hc send t57w "9f130608 ended"`. The trial counts only from then.
3. Keep watching: leaves from issues/chart/verify-fixture-builds (V2) and issues/chart/verify-input-cache (V3) when they appear under issues/open. V3 is unblocked: the operator chose it in c-framework, and lean-tests merge-gate 1d is dropped.
