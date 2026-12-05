# Fork notes brief: lean-tests, fork lane-shape (slots B, C, D)

You are a consultant seat for the chart-issues door (A, t4vv) on chart `lean-tests` in `/home/ivan/Work/infra/tamdoma/framework`. Work alone; do not read other slots' `lane-shape-*.md`. Edit no file except your return file. Under 600 words.

## Task

Blind notes on `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/forks/lane-shape.md`. The operator chose V3 (verify-input-cache: skip a verify lane whose declared inputs are unchanged since a green run; full verify stays at every merge). Check the fork's facts against `package.json`, `.claude/hooks/scripts/run-verify-stages.ts`, `.claude/hooks/scripts/rerun-named-failures.ts`, the handed-off leaves `issues/open/lean-tests/test-trim/verify-lane-split/` and `verify-collapse/` (brief.md, design.md), and `issues/chart/verify-input-cache/` and `verify-fixture-builds/` (CHART.md, INTAKE.md, slots/map-merged.md). Do not propose akrogon changes.

## Note definition

For each question: (1) your pick with reason and cost; (2) each rejected option with reason; (3) evidence with source; (4) pitfalls with what removes each (for example: area serial lanes run one after another, so a heavy area does not overlap another; how a hook test that reads skills is told apart from a pure hook unit test, by script, not by reading); (5) any question the fork misses. Name what the superseding leaves' done-criteria must add or drop compared with the current briefs.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/lane-shape-<your slot letter>.md`, then run `hc send t4vv "done <your slot letter>: <absolute return path>"`.
