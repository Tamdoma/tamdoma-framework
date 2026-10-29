# Brief: verify-lane-balance

## What

Script membership in package.json's `framework:verify:rest-a` to `rest-d` lists, and which members `framework:verify:core` starts directly, is rearranged using per-script times taken after chain-recorded-audit lands, so the cheap and core verify stages together finish below 4.01 min on this host (A,B,C). No script is removed or changed and no runner is added.

## Why

Tamdoma/tamdoma-framework#456 and the operator's goal of merges faster than before the cutover. Once chain-recorded-audit removes the live chain audits, rest-b (255 s in the 2026-10-28 log) is the longest lane and verify lands near 4.5 min, slower than the best pre-cutover green merge run, 4.01 min (issues/verify-runs.jsonl, 2026-10-24..26). This leaf consumes chain-recorded-audit's result: the post-change per-script durations at this leaf's base.

## Done-criteria

1. On this host, `bun run framework:verify:cheap` followed by `bun run framework:verify:core` takes less than 4.01 min in total and less than at this leaf's base, with before and after times per stage and per lane recorded in the report (A,B,C).
2. Every script the two stages ran at the base still runs as often as it did, with the same pass/fail results (A,B).
3. If no arrangement reaches criterion 1, the report names the measured floor and the script or lane that sets it, and the leaf stops instead of claiming done.
