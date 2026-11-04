# Brief: satellite-lighthouse-repeat

## What

In `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `runLighthouse` runs each sampled page again while no run of that page meets every applicable floor, up to three runs. One rule function decides whether a single run meets every floor in `config.lighthouse_floors`, honoring the noindex SEO exemption, and `runLighthouse` (to decide a rerun) and `checkLighthouse` (to give the verdict) both use it. Categories are never combined across runs. The recorded output that `collectLighthouseEvidence` returns keeps `scores` as the passing run's scores, or the last run's when none passes, and adds `runs` listing every run's scores in order. A normal passing audit writes no new artifact. (A,B) A page fails `LIGHTHOUSE_FLOOR_FAILED` only when none of its runs passes, and the failure names every run.

## Why

#520: five network-build runs under machine load each failed the performance floor on a different page, and the same pages passed earlier builds. Manual runs on one failing page scored 87 and 93 back to back, with only TBT moving. `runLighthouse` makes one call per page and `checkLighthouse` compares that single score set to the floors (`audit-core.ts:1283-1303`, `:1605-1630`). Each failed run costs 15-20 minutes and leaves deploy readiness stale. LESSONS 2026-10-29 records repeating a failing page and judging its best run as the measured rule.

## Done-criteria

1. With page runs returning performance 80 then 90 against a floor of 85, the audit passes, runs that page twice, and `collectLighthouseEvidence` output records both runs. Before the change, the same first run fails `LIGHTHOUSE_FLOOR_FAILED`. (A,B)
2. A page below a floor on all three runs fails `LIGHTHOUSE_FLOOR_FAILED`, the failure lists all three runs, and the page is not run a fourth time.
3. A page whose first run fails only SEO and whose second run fails only performance, with a third run failing too, fails. A pass made by combining categories from different runs is never accepted.
4. A noindex page's SEO score is exempt on every run, as before.
5. A page whose first run meets every floor is run exactly once.
6. An unparseable Lighthouse result still halts `LIGHTHOUSE_RUN_FAILED` at once and is not counted as a run. (A,C)
7. Recorded Lighthouse output without `runs` replays through `checkLighthouse` to the same verdict as before.
