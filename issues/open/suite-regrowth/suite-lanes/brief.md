# Brief: suite-lanes

## What

After the four cut leaves and the wiring leaf land, spread what remains of `framework:verify:core`: `test:audit-satellite-network` becomes two core members (`:fixtures` for its fixture-runner half, `:unit` for its bun test half) with an alias plan that keeps the alias check green; multi-file scripts whose time is spread across files run with `--parallel=3` or `4`; `test:sb-hero-first-paint` becomes its own core member with no change to its runner; and the rest lists are rebalanced once. This leaf alone edits these package.json lines. It consumes the `Done in` lines of one green merge run whose tree holds all five blocking leaves (located through akrogon's verify-run ledger at the registered framework root and read with `akrogon log <recorded log path>`) and the wiring leaf's package.json and verify-aliases state.

Blocked by updater-history-walk, emdash-dev-waits, deploy-core-waits, satellite-test-waits, wiring-checks-cheap: consumes the cut leaves' post-cut merge-run `Done in` lines and the wiring leaf's package.json and verify-aliases state.

## Why

After the cuts, several single members and the hand-kept rest lists are still well above an early-November-sized core (rest-a ~475, rest-c ~445, rest-d ~390, audit-satellite-network ~380, satellite-network ~330 s today), and core lane work roughly doubled since 10-24, so the layout needs one pass over measured post-cut times.

## Done-criteria

1. Each half of `test:audit-satellite-network` passes solo in the leaf worktree, and both halves and `test:sb-hero-first-paint` are direct core members.
2. Each script given `--parallel` passes solo in the leaf worktree and takes less time solo than it did before the flag, both recorded in the implementation report.
3. The implementation report shows, from one green merge run whose tree holds all five blocking leaves (the last of them to land, or a later run), the longest core member or rest list for the layout before this leaf and for the new layout, and the new one is shorter. In that arithmetic a script given `--parallel` counts at its recorded serial time, the audit unit half at its bun-printed time and the fixtures half at the remainder. The report also states the run time outside the cheap and core stages from that log.
4. `bun run framework:verify:cheap` passes, including its check that every script and test file is reached exactly once.
5. A move whose script goes red only under the new parallelism is dropped or fixed at its source, and the report names each such move.
