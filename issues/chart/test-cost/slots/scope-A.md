# Scope notes, slot A (written before reading B, C)

## Measurement (kept log, technical-page-inventory test_changed, 825 s, 101 scripts; per-script "Done in" lines; read 2026-10-13)
- Top 10 scripts = 638 s (77%). All 10 are (always). test:cf-workers-deploy alone 227 s (27%), then render-satellite 84, variant-review 64, variant-parity 52, e2e:emdash-kit 47, motion-probe 46, playback-probe 40, satellite-content 28, satellite-network 26, audit-satellite-network 24.
- 80 scripts run under 5 s each, 47 s total (6%).
- So the count of scripts barely matters. A few slow, always-selected browser/deploy suites are the cost.

## Challenge to the operator
- "Not running all of them" alone gains little: dropping the 80 fast scripts saves ~47 s of 825. The gain is in the 10 slow ones: run them less often (only when their code changes), make them faster, or run them side by side.
- Running fewer tests per leaf is already locked as "cannot silently hide a test" (leaf-speed test-changed-breadth Taken). Un-marking the slow ten needs their real reads resolved, or the operator relaxes that lock (merge verify then becomes the only net for them).

## Options
- a Bounded parallel pool, longest-first: makespan floor ~cf-workers-deploy 227 s, so ~4-5 min instead of 14. No coverage change. Cost: memory per run rises (browser suites overlap), sized by the sweep.
- b Make the slow ten path-owned: each runs only when files it reads change. Biggest per-leaf gain for most leaves. Cost: reads resolution per suite; risk of hiding a test if done by folder guess (breadth lock).
- c Make the slow ten shorter: e.g. cf-workers-deploy has single cases at 7-15 s (log); profile the top 3 suites. Gain bounded per suite; no coverage risk.
- d Relax the lock: leaf runs owned tests plus a fast smoke; full suite only at merge (akrogon framework-test-scope destination). Biggest gain, but a broken browser test is found at merge, after review, and the leaf reopens.
- Pick: a now (no coverage question), then b for the top 10 only, c for cf-workers-deploy. Keep the lock; d only if a+b leave leaves above ~5 min.
- Fold akrogon framework-test-scope into this chart: same destination, no answers yet.
