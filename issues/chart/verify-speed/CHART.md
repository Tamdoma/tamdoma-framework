# Chart: framework

## Destination
`bun run framework:verify` keeps every merge proof (every core script runs, every failure shown, non-zero exit, root-state guard) and clears the merge queue faster: one full run covers a whole batch of leaves (batches stop breaking on `checksums.json`), each run is shorter through five parallel lanes, and the test pile stops regrowing through a no-double-run check and a cheaper-proof review rule. Two slowest suites run their cases and files concurrently, and merge stops repeating checks the full verify already runs (akrogon `merge_covers`). No dependency map or selector.

## Forks taken
- [Verify shape](forks/verify-shape.md) round 3 (2026-10-08): 1a no selector, 2a batching leaf, 3a five lanes, 4a pile rules.
- [Verify shape](forks/verify-shape.md) round 4 (2026-10-08): 1b hot-suite leaf now, 2a recorded time no ceiling, 3 akrogon `merge_covers` leaf now, 4a no new ranking.

## Open forks

## Fog

## Off route
- Nested `hooks:selftest` stall on Bun 1.4.2 spawnSync: owned by `issues/chart/bun-spawnsync-stall` (operator answered 1a 2a, 2026-10-08).
- Merge-time subset selection and a nightly run: verify-gate 2c and reporting-main-run 2a kept; operator rejected a dependency map (round 3 1a, 2026-10-08).
- Replacing the leaf-gate ownership map with `bun test --changed` (C Q-E2): later, not this destination. akrogon two-way batch split: landed in akrogon 27adeef.
- Running `framework:verify:fast` beside core as a sixth lane (A, C Q-C2): not chosen; selftest under browser load.
- #190 (verify:core red on checkout paths with spaces): separate report, not part of this destination.

Handed off 2026-10-08
