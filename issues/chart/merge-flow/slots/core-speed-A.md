# Core speed notes, slot A, 2026-10-11

## Q1
- Pick: change scheduling first, test code second. rest-a is about 90 scripts run one after another (package.json:165). Split it into lanes balanced by measured member time so no lane is longer than the next long pole. test:cf-workers-deploy is 3 files run in one bun process, so run its files with --parallel=3 and look at the 40 s test only if the file floor stays high. Reason: scheduling changes touch no test logic, so they cannot weaken a proof. Cost: package.json edits plus one timing run, and more concurrent load on the box (the flake fork's bounded waits must land first).
- Rejected: rewriting slow tests first. More risk per second saved, and each rewrite needs its own review.
- Rejected: dropping coverage. Off route.
- Evidence: better-than-training · package.json:164-166, gate-speed-C.md measured table, gate-rebuttal-B.md F1, 2026-10-11.
- Pitfalls: more parallel lanes mean more load, which is what made the video probe flake. Removed by ordering this after the flake leaf. Lanes balanced by today's times drift. Removed by recording member wall times so the next split uses data.
