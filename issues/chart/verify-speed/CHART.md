# Chart: framework

## Destination
`bun run framework:verify` keeps every merge proof (every core script runs, every failure shown, non-zero exit, root-state guard) and clears the merge queue faster: one full run covers a whole batch of leaves (batches stop breaking on `checksums.json`), each run is shorter through five parallel lanes, and the test pile stops regrowing through a no-double-run check and a cheaper-proof review rule. No dependency map or selector.

## Forks taken
- [Verify shape](forks/verify-shape.md) round 3 (2026-10-08): 1a no selector, 2a batching leaf, 3a five lanes, 4a pile rules.

## Open forks
- [Verify shape](forks/verify-shape.md) round 4: hot-suite concurrency, done time, duplicate merge checks, timing ranking

## Fog

## Off route
- Nested `hooks:selftest` stall on Bun 1.4.2 spawnSync: owned by `issues/chart/bun-spawnsync-stall` (operator answered 1a 2a, 2026-10-08).
- Merge-time subset selection and a nightly run: verify-gate 2c and reporting-main-run 2a kept; operator rejected a dependency map (round 3 1a, 2026-10-08).
- Replacing the leaf-gate ownership map with `bun test --changed` (C Q-E2) and an akrogon two-way batch split (C Q-E4): later, not this destination.
- #190 (verify:core red on checkout paths with spaces): separate report, not part of this destination.
