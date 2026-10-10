# Chart: merge-gate

## Destination
A leaf that passed its checks fails at merge only for reasons merge alone can reveal, a red merge run frees the serial merge turn early, and gate runtime is visible per run.

Route: lifecycle (debate no)

## Forks taken
- verify-speed round 4 2a lock: per-run time recorded with no ceiling (A,B,C keep)
- [Cheap checks](forks/cheap-checks.md): one cheap group workers run, fast = cheap + selftest, checks = test_changed + selftest, schema gate base from AKROGON_BASE or --base (1a 2a, 2026-10-10)
- [Load flakes](forks/load-flakes.md): dist captures served from disk where no server is needed, suite --timeout floors plus a deploy-core deadline, blepsis full ids, Bun revision assert, proof by reproduction or removed path (1a-5a, 2026-10-10)
- [Fail fast](forks/fail-fast.md): merge stops after a red fast, every failure within a stage listed, stage times printed, one entry (1a 2a, 2026-10-10)
- [Selector lock](forks/selector-lock.md): lock is merge-only; seats get a `selected` check (area suites, select-all runs core lanes), stop signal printed per stage (1a 2a 3a, 2026-10-10)

## Open forks
None.

## Fog
None.

## Off route
- #208 scratch rule: no live conflict (C systems rebuttal R4, B).
- #207 queue admission, drift, base-red: akrogon seeds.
- Base-red rerun repeats the whole verify instead of the red stage (merge-issue SKILL.md:65): akrogon seed (fail-fast C).
- #210 `merge_covers`: applied on main in b7ff45e46 (2026-10-10), per verify-shape.md:106.

Handed off 2026-10-10
