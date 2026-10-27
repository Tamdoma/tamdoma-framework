# Which bottleneck candidate to pursue

## Question

Q1: What to do with I2 (core verify waves)? 1a measure first (2 runs each, ~20 min, scratch), chart only at ≤80%; 1b chart now with the gate inside the leaf; 1c stop.

Q2: Add I1 (skip hook-test copies, ~3 s) anyway? 2a skip; 2b add as a small leaf.

### Carries

Locks from `issues/chart/check-speedups/CHART.md` Off route and `issues/chart/leaf-speed/`.

## Findings

See INTAKE.md Agent findings. B: I2's gain has no causal baseline (summed wall is not CPU work). C: ranks I2 first after correcting the stage-runner behavior. A: copy timing confirms C's I1 size.

Measurement design (A, 2026-10-26): the core critical path is the sequential `rest-d` lane (344.5 s in-core median). Waves only help if rest-d itself runs faster with less contention. Probe: alternate full core and rest-d alone, twice each, in a scratch worktree at 8d9d17959. Results (A, 2026-10-26, scratch worktree at 8d9d17959, default /tmp; summary in `slots/core-probe-summary.txt`; scratch removed):

- Full core, quiet host (load 2-3): 222 s and 244 s. Critical path `rest-d` 222 s and 244 s inside core.
- `rest-d` alone: 163 s at load 27, 227 s at load 65 (another workload started on the host).
- Inside `rest-d`, in-core vs alone: satellite-network 58 vs 28 s, variant-parity 65 vs 52 s, lighthouse-floor 42 vs 41 s, renderer-expectations 30 vs 16 s.
- Verdict on I2: `rest-d` alone is already 73% of core, and barrier waves add every other wave on top of it. No wave layout reaches ≤80%. Dropped per Taken 1a.
- Side finding: quiet-host core members run about 2x faster than merge-time medians (hooks:selftest 46-50 s vs 146.8 s, cf-workers-deploy 112-116 s vs 193.5 s). Outside load moved `rest-d` alone from 163 to 227 s (+39%). The merge-time slowdown comes mostly from other work on the host, not from core's own concurrency.
- An earlier attempt with TMPDIR under the 119-character scratchpad path crashed Chrome (socket path over the ~108-character limit) and hung a test. Discarded.

## Taken

Operator 2026-10-26: "1a | 2a |". Measure I2 before charting, chart it only if core runs at ≤80% of today's time. Skip I1 as below the 20% bar. Foreclosed: chart I2 without measurement (1b), stop now (1c), I1 leaf (2b).
