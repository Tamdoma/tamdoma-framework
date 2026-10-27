# Brief: cheap-parallel

## What

`framework:verify:cheap` in `package.json` runs its existing member list under `bun run --parallel --no-exit-on-error` instead of `--sequential`, with no member added or removed. Cheap finishes in at most 80% of its before time on the same host, still runs every member once, still names every failing member and still stops `framework:verify` before core on any failure.

## Why

Cheap runs its 21 members one after another, 26.7 s solo (`issues/closed/verify-revisit/verify-lanes-rebalance/implementation/report.md`). It runs inside every leaf check (`checks.cheap` in `akrogon config`) and at the start of every merge verify. On 2026-10-25 the same list measured 14.1 s under `--parallel --no-exit-on-error` against 26.7 s sequential, with the same five pre-existing failing members in the shared tree (`issues/chart/check-speedups/slots/map-rebuttal-C.md` point 6).

## Done-criteria

1. With `AKROGON_BASE` set to the leaf base, as `checks.cheap` runs it, `bun run framework:verify:cheap` on a green tree runs every member of its list exactly once, concurrently, and exits 0. (A,C)
2. With two cheap members broken at the same time, `bun run framework:verify:cheap` reports both failing members by name and exits non-zero, and `run-verify-stages.ts` does not start the stage after cheap. (A,B)
3. At least three consecutive `bun run framework:verify:cheap` runs in the leaf worktree give the same exit code and the same set of passing and failing members, and `git status --porcelain` is unchanged from before the first run. Output order may differ. (A,C)
4. `test:browser-owner` is still a member of cheap, cheap is still the only stage before core, and no check alias or Bun test file is reached in both cheap and core. (A,B)
5. Cost: median external wall time of `bun run framework:verify:cheap` on head is at most 0.80 × the median on base, under the measurement rule in design.md, with every run's wall time, loadavg and Bun version recorded in the implementation report.
