# Suite floors: 5000 ms default deadline

## Question

1. How do the subprocess-chaining cases stop failing on bun's 5000 ms default under load?
   - 1a (recommended) per-suite `bun test --timeout` floors on test:technical-page-inventory and test:homepage-design, sized from a throttled measured run; site-design-chain tests 1-3 use the existing `chainTest` with a limit sized the same way.
   - 1b a floor on every unflagged `bun test` script (foreclosed by the operator 2026-10-10).
   - 1c run the CLIs in-process (drops the CLI boundary the cases prove).
2. One leaf for the three suites or one per suite?
   - 2a (recommended) one leaf: same mechanism, same fix, one throttled proof.
   - 2b one leaf per suite.

### Carries

Signposts 3a, 5a. Merge-gate load-flakes Taken 2026-10-10 (operator): "2a: `bun test --timeout <ms>` sized from measured valid runs ... Foreclosed: retries, capacity limits, a global timeout raise, a file-level deadline text check."

## Findings

- better-than-training · one-mockup-layout check-verify-1795104459518-4006723.log:9018-9019 · `ingest-spider-findings CLI > criterion 1` 5652.50 ms "timed out after 5000ms" (A,B,C); C also cites resolver-keeps-output-path at 5,629 ms.
- better-than-training · impeccable-html-captures log · site-design-chain `broken fixture package` 5253 ms, `killed 1 dangling process` (B,C); test 4 already uses `chainTest` 12 s (122d04758, 107cf6250) (C).
- better-than-training · design-prep `design-phase close survives pruned handoffs` 5001.74 ms, also red on main 7556d9d9b; 17 sequential bun spawns, 2.8 s idle (B,C); sibling `design-prep home rebind` 5,024 ms on 9d3f2b801 (C read; B did not).
- better-than-training · A measured 2026-11-19 on bun 1.4.4: bunfig `[test] timeout = 100` did not fail a 300 ms test, so the bound lives in each command or test (A).
- better-than-training · `systemd-run --user --scope -p CPUQuota=15% true` exit 0 on this host 2026-11-19 (A); precedent verify-load-flakes DC5 (B,C).
- C: a bare `--timeout` on test:satellite-network leaves dangling children; tests 1-3 need `chainTest`. C accepts one leaf only with that condition.

## Taken

A's pick under full autopilot (not operator words), 2026-11-19: 1a, 2a. `test:technical-page-inventory` and `test:homepage-design` get a `bun test --timeout` floor sized from a run measured under `systemd-run --user --scope -p CPUQuota=15%`; site-design-chain tests 1-3 use the existing `chainTest` with a limit sized the same way, so a timeout kills the process tree. One leaf. Proof: each named case red at base and green at head under the same throttle, with measured durations and the chosen values recorded in the report.
Reason: the operator's 2026-10-10 rule (per-suite floors from measured runs, global raise foreclosed); chainTest is the repo's existing tree-kill for this suite (C); one mechanism, one proof, one merge (A,B).
Rejected: 1b (foreclosed by the operator), 1c (drops the CLI boundary), 2b (three merges for one mechanism).
Standing dissent: C first proposed one leaf per suite; accepted one leaf with the chainTest condition.
