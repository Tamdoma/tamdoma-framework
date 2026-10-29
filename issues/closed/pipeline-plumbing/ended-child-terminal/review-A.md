# Review A: ended-child-terminal

- Base: `a61f027e0` (AKROGON_BASE at review)
- Reviewed head: `77d7261e9` (test `8d56bfb9f` + product `77d7261e9`)
- Verdict: **nits**

## Scope checked

Diff `a61f027e0...77d7261e9`: `hook-state-core.ts`, `hook-state-tracking.ts`, `effort-evidence.ts`, `recheck-completion.ts`, `tests/pruned-child-replay.test.ts`. Judged against `plan.md` D1–D7, brief done-criteria 1–5, design exclusions, `implementation/report.md`, and live callers (`grep evaluateAgentStopBefore/childJudge` — only `evaluateAgentStop`/`recordAgentStop`/`recheck-completion` reach it; live passes no judge).

## Criteria

| Criterion | Result |
|---|---|
| 1 retained `stop_sequence` child completes | Proven: `ended-c1` over all three replay routes asserts `completed` + `terminal: 'failed-terminal'`; red at base with `not yet terminal` (planning log). |
| 2 same, no ledger entry | Proven: `ended-c2`. |
| 3 excluded endings / tool_use / late stamp block | Proven: `ended-c3` 10-row matrix (retained + absent); planning breaks show each row flips green under its own violation. |
| 5 recorded start after the ending keeps blocking | Proven: `ended-c5` both `ended` and `ok` shapes + retargeted `criterion 3`. |
| 4 retained offered `end_turn` without handback blocks | Proven: `ended-c4` asserts `was offered and has no successful handback`. |

Checks: `check ended-child: 0` (12/12) and `check fts: 0` (25/25 live-path regression) on the head; `akrogon verify` green on `77d7261e9` (receipt `ab6e43cb-68db-4a49-b3f7-047646f1b29b`). Deliberate breaks shown red and reverted (`check impl-break-retained: 1`, `check impl-break-reconcile: 1`).

## Semantics verified

- `childEvents` is the `before` slice (`event.at < beforeAt`), so only starts strictly between the transcript ending and the worker stop invalidate — the criterion-5 window exactly.
- `evaluateAgentStopBefore`: ledger-terminal latest event still short-circuits; no judge → identical push of `child-not-terminal`. Live `evaluateAgentStop`/`recordAgentStop`/`holdPendingStop` paths pass no judge — unchanged.
- `ended` in `inspectWorkerTranscript` cannot count as a worker ending: `handbackMessage` stays null → `legacyTerminalEvidence` still refuses; Bash-notice closing keeps using `terminal.index` (unchanged precedence).
- Design exclusions held: no text matching, no age rules, no TaskStop integration, no slot-claim edits.
- `recovered_children` proof names `failed-terminal` for ended children (residue report requirement).
- AREA.md claim still true: `evaluateAgentStop` is the one live terminal-stop rule; the judge is replay-only. No documented behavior changed; no stale doc claim found (`grep` over docs/AREA/README for the child rule).

## Nits

- N1 — `inspectWorkerTranscript` accepts a non-string truthy `stop_reason` (e.g. a number or object) as `ended`. Deferred: the host writes only strings/null today; no transcript source produces a malformed stamp, and the criterion's wording ("non-null") literally permits it. Promote: a real transcript carrying a non-string `stop_reason`, where crediting it as a harness kill hides corruption.
- N2 — The start-vs-ending reconcile compares ms timestamps (`start.at > terminalAt`); a child resume stamped in the same millisecond as the ending is credited. Deferred: ledger `at` and transcript ISO stamps are both ms-granular, so no finer order exists at this boundary, and equal-ms supersession has no recorded case here (the 2026-10-17 held-stop lesson used ledger order, unavailable against a transcript stamp). Promote: a recorded resume within the ending's millisecond that a replay wrongly recovered.

## Evidence

- Criterion tests: `check ended-child: 0 implementation/check-ended-child-1793227961674-1792612.log`
- Live regression: `check fts: 0 implementation/check-fts-1793227982552-1793530.log`
- Red at base: `check ended-child: 1 implementation/check-ended-child-1793227744930-1662674.log`
- Breaks: `check impl-break-retained: 1 implementation/check-impl-break-retained-1793227943192-1780466.log`, `check impl-break-reconcile: 1 implementation/check-impl-break-reconcile-1793227951778-1790344.log`
- Verify: `verify leaf 77d7261e945d0298b68981378e73b1d9815b927f: green`
