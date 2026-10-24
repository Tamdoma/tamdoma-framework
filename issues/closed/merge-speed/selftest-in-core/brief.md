# Brief: selftest-in-core

## What

`hooks:selftest` (45-77 s in merge logs) becomes a direct member of `framework:verify:core`, running beside the other core members. `framework:verify:cheap` becomes the only stage before core. This consumes rest-lanes' four-lane core, so this leaf's before and after differ only by where selftest runs.

## Why

Selftest runs alone before core today, adding its full time to every green merge. Fast-before-core was kept because selftest used to hang under load. That hang was a Bun 1.4.2 spawnSync defect, removed by the bun pin (chart bun-spawnsync-stall, closed 2026-10-08).

## Done-criteria

1. `hooks:selftest` is reached exactly once in `framework:verify`, as a direct member of `framework:verify:core`. The stage before core runs `framework:verify:cheap` alone, and a red cheap still stops core from running, with core reported as not run.
2. Every check `framework:verify` runs today still runs, the same number of times. No check is retried, skipped or loosened. A failing selftest still makes the verify exit non-zero, with every other core failure shown. The selftest checkout guard and the root-state guard keep every check they make today.
3. On this host, three full verify runs at this leaf's final head and three at its base are run under comparable load. Every head run is green (B). All runs are recorded in the implementation report with per-stage and per-member times, and every red is recorded too, including diagnostic reds. The head's median time for the stage before core plus core is lower than the base's median (C).
4. A selftest red, timeout or checkout-guard report that appears only at the head is diagnosed and fixed at its cause under Repair scope. It is never fixed by narrowing the guard, retrying, or moving selftest back without recording the cause in the implementation report (B,C).

## Repair scope

A red seen only under the new layout is diagnosed for its cause, and the cause is fixed where it lives. That may be a core member's own code or tests, when it shares scratch, order or checkout state with a member it now runs beside. Such a fix changes no locked decision, adds no feature and changes no acceptance rule. Each one gets a fail-first reproduction in the owning code's own tests, and every changed stage and its consumers rerun. The before-and-after measurements in the criteria are taken on the final repaired head. When a cause cannot be fixed within those limits, the leaf stops `failed` and names the cause, the member and the evidence. (A,B,C)
