# Implementation report: legacy-shell-notice

Base: `c71f316ec` (AKROGON_BASE, unchanged by refresh — `git fetch origin` returned no new commits).
Head: `a060d7beb` on branch `legacy-shell-notice`. Run was serial-solo per plan D9.

## Changed files

- `.claude/hooks/tests/phase-advance-replays.test.ts` — new tests + p10 leg correction (commits `1ed35d6d9`, `35fbddcf5`, `77f40e8a5`).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript` restructured per plan D1–D4 (commit `a060d7beb`): indexed attributed-entry scan; a Bash launch closes only on an attributed `isMeta` host task-notification (`task-notification`/`session-task`) with matching `<tool-use-id>`, matching `<task-id>` when the launch result recorded one (parsed from `Command running in background with ID:`), `<status>completed</status>`, positioned after the launch and before the final `SubagentHandback` call; `handbackMessage` now requires the last attributed entry to be that call's successful `toolEndsTurn` result. `recheck-completion.ts` untouched, as planned.

## What went wrong and was fixed

- Plan-era first run of the new tests hit `Cannot find package 'js-yaml'` — the worktree had no `node_modules`; `bun install --frozen-lockfile --backend=copyfile` fixed it.
- First implementation red: `launchResultTaskId` captured `b8d6j46tp.` (trailing period) with `\S+`; corrected to `[A-Za-z0-9_-]+`. Committed in `a060d7beb`.
- The old test's p10 leg (`replay: deferred record whose transcript records a launch reports unresolved naming it`) turned red because the launch now clears and the handoff-seeded replay reaches the completer's context-delivery gate (`CONTEXT_DELIVERY_FAILED`, recording predates paged prompts — plan D6). Leg updated to assert the launch is no longer named open and the delivery gate blocks; committed `77f40e8a5` with `Test-Change` trailer.

## Proof

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1–3 | `akrogon run-check --name legacy-shell-notice-tests -- bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "<case>"` | `a060d7beb` | Green — `check-legacy-shell-notice-tests-1792446618653-909602.log` (C1 completes through the shared completer, `completion_outcome: passed`, cli-replay verified record appended), `…-909792.log` (C2: 14 synthetic variants all exit 1 `unresolved`), `…-910763.log` (C3 Agent launch stays open with a completed notice). |
| 4 | `akrogon run-check --name legacy-shell-notice-tests -- bun test ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` | `a060d7beb` | Green, 46 pass / 0 fail — `check-legacy-shell-notice-tests-1792446665026-932779.log`. Live stop handler, held-stop drain, ledger replays (p6/p10/p11/p12) unchanged. |
| cheap | `akrogon verify` | `a060d7beb` | `verify leaf a060d7beb: green` — `implementation/check-cheap-1792446709725-960233.log`. Seconds-to-minutes commands; wall time under a minute each. |

## Red-before evidence

Criterion 1 on base `c71f316ec` (test-only commit `1ed35d6d9`): `unresolved: recorded launches still open: Bash background task toolu_016YNXBXBy5wAKSSvyeTXic6` — `check-legacy-shell-notice-tests-1792446128548-744055.log`. Criteria 2/3 are refusal guards green on base by design.

## Limitations

- The R1 Agent-launch refusal stands (criterion 3 covers it).
- A notice for a Bash launch whose result recorded no task id matches on tool-use id alone (plan D3 fallback).
- The p10 recording predates paged context, so the criterion-1 seed is direct-mode; the completer's context-delivery gate on handoff skills is unchanged.
