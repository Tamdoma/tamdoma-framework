# Intake: merge-speed

## Scope

A framework merge spends about 285 s in `bun run framework:verify`; the session transport (chart capture-session) halved one core member and the merge did not get faster. Find what sets the merge's wall time and shorten it.

## Provenance

- Operator, chat 2026-10-20, after the capture-session result: "is the merging faster now? Can you analyze", then "chart merge speed, use both active consultants in your tab. We need to figure this out."

## Source: operator 2026-10-20

"chart merge speed, use both active consultants in your tab. We need to figure this out."

## Agent findings

A, 2026-10-20, from issues/verify-runs.jsonl merge-scope green runs and their verify logs (read through `akrogon log`), 15 runs 2026-10-19 15:55-22:58 UTC:

- Merge attempt wall equals the verify run (attempt 22:58:49-23:03:43, verify 22:58:51-23:03:41). The verify command is `bun install --frozen-lockfile --backend=copyfile`, `akrogon guard own-modules`, then `bun run framework:verify` = `run-verify-stages.ts` running `framework:verify:fast` (sequential: cheap lane then hooks:selftest), then `framework:verify:core` (12 members in `bun run --parallel`, three of them the sequential rest-a, rest-b, rest-c lanes).
- Stage walls: fast 71-103 s, core 200-257 s; whole verify 280-347 s.
- test:meta-content-coverage dropped from 174-222 s to 93-99 s after session-transport merged (22:20 UTC); core wall stayed 200-209 s, so meta was not core's slowest member (on 20:11 core 202.5 s with meta 178.3 s).
- test:playback-probe reads 44 s or 105 s before the transport and about 100 s after; unexplained.
- Bun-test durations in the log: cf-workers-deploy 111-135 s, playback-probe ~100 s, meta ~97 s, hooks:selftest 44-77 s, render-satellite ~39 s; rest-a's bun tests sum to about 115 s, but rest-a also runs typechecks, validators and scripts whose time the log does not report. Correction 2026-10-20: per-script wall is logged as bun's `Done in` lines; core's wall is rest-a's (slots/map-merged.md).
