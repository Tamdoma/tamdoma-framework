# Issue: framework-speed-wins

- [rejects-swap-landed](rejects-swap-landed/brief.md): In test files whose trim leaves have landed, swap each slow `expect().rejects` in tests of 5 s or more for a captured outcome, keeping only swaps that cut time (one swap: 26.2 to 3.4 s).
- rejects-swap-rest: retired 2026-12-06 (lean-tests forks/scoped-verify.md Taken Q3; the landed run kept zero swaps, learnings/LESSONS.md).
- [deploy-settle-flake](deploy-settle-flake/brief.md): Reproduce and fix the Workers deploy-core settle flake (a quarter of merge reruns in 7 days).

Read as (lean-tests forks/seat-full-verify.md Taken, 2026-12-06): a seat never runs a full `framework:verify` or `framework:verify:core`. A criterion asking for a full run, core or whole-verify wall time, or a before/after full pair is met by land runs (the latest green land matching the leaf's base, and the leaf's own land), read by the door after the land. In the seat, run each needed script alone, one at a time.

Also read as (lean-tests forks/seat-full-verify.md correction, 2026-12-06): no seat starts a CPU load generator (busy loops, `stress`, hog processes in a scope) to force contention. A leak ran 6 hogs at about 83% CPU each for 3h26m (watch t1xw, hook-lane-trim-area seat). To force CPU scarcity for a flaky-cause proof, the seat limits the test's own run instead: `systemd-run --user --scope -p CPUQuota=<n>% -- <one test file>` inside `akrogon run-check`, with a `timeout`, so nothing outlives the run.
