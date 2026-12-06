# Intake: framework-speed-wins

## Source

Operator, in the door (t4vv), 2026-12-06, verbatim, in sequence:

1. "Can I even increase the limits?"
2. "What's the ideal limit on a per repo basis?"
3. "If we're able to solve the load during merging and testing."
4. "OK, ask the consultants to think extra hard and be very creative to find ways to optimize for speed without sacrificing quality and costs even more in the framework. Then chart it out on autopilot. Small to medium changes that will move the needle a lot."

Context the door gave before message 4 (door's words, not the operator's): framework runs `repo_max_active: 4` of `max_active: 10` on a 32-thread, 123 GB machine with load average 25 over 15 minutes; the door estimated 6 to 8 framework leaves once merge and test load is solved, limited by model account usage, rebase churn on shared files such as `package.json`, and how many leaves are ready.

## Agent findings

- Reading (A's, semi-autopilot): "speed in the framework" covers (L) how fast framework work goes from leaf to landed (seat test runs, verify, merge, review and repair rounds, rebases) and (W) how fast the framework's own client runs go (blueprint walks, skills, batch work). Both are mapped. The map shows where the needle is, and the split follows it. Changes that live in akrogon's own code are recorded for the akrogon door (t57w), not built here.
- Already charted, not redone: lean-tests (test trims, verify-area-lanes, verify-area-collapse); the akrogon door's verify-fixture-builds (V2) and verify-input-cache (V3); the handed lean-* charts; older speed charts (check-speedups, leaf-speed, merge-speed, merge-verify-time, verify-speed, website-speed, emdash-speed, test-cost, verify-time-tradeoffs), all handed off or closed.
