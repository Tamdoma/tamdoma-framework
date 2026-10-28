# Leaf draft review, slot C: capture-settle-signal

Disagreements only. Tiers: T1 recorded log/review, T2 code, package, draft or fixture inspection 2026-10-28, T3 inference.

## forks/settle-signal.md

none

## brief.md

none

## design.md

1. F1, "nothing new started" has no defined window, so criterion 1 can recreate a load-dependent failure. Settlement is: wait for pending to empty, run one more page task, repeat while a check finds something new. On criterion 1's page a new request starts every 100 ms. If a check round-trip takes longer than 100 ms, which host load can cause and is the premise of this leaf, every check finds a new ping and settlement runs to the 30 s failure. The design's open-accounting note must pin the invariant, not leave it to the plan to discover: a start counts as "new" only relative to a snapshot taken before the extra task, and starts first made by a page timer do not extend settlement beyond that task. Without that line the implementer chooses between a settlement that is again timing-sensitive and one that drops chained starts. (T3 from T2, design.md Leaf architecture open-accounting note and forks Q1 wording, 2026-10-28; T1, check-verify-1793184788378-3867299.log for load-delayed browser round-trips in this capture.)
2. F2, criterion 3 has no proof seam, so its only proof is a roughly 30 s case added to every deploy-suite run. The failure fires at the existing 30 s bound, the design excludes changing that bound's value, and no shorter test-scoped bound is named. The deploy suite took 150.3 s in the 2026-10-28 merge log and runs inside every merge verify, so this is a permanent price, on the chart whose cost is merge time. The design must state which it accepts: the 30 s case in the suite, or an internal bound the test can shorten while production keeps 30 s. Today the implementer must guess, and also set the case timeout above 30 s against the suite's `--timeout=30000` default. (T1, INTAKE F5 suite duration 2026-10-28; T2, package.json `test:cf-workers-deploy` `--timeout=30000` and capture cases passing 300000 individually in deploy-core.test.ts, inspected 2026-10-28; T2, design.md Exclusions.)

## readiness.yaml

none
