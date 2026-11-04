# U2 worker report — session-ended close CLI

## Changed files and reasons
- `.claude/workflow/scripts/stop-excluded-worker.ts` — the only file the brief assigns. Implements D1–D4, D10:
  - `parseArgs`/`USAGE`/header: new `--session-ended` boolean flag.
  - `StillDeps.list?: () => string[]` added; `confirmStill` resolves `deps.list ?? (() => targets)`, samples via the lister before and after the sleep, and compares the two samples as path->sample maps so a file created mid-window under a declared directory fails stillness.
  - `confirmDispatchTermination` passes `list: () => windowTargets(dispatch, handoff)`.
  - Session-close helpers: `sessionTasksDir` (`CLAUDE_CODE_TMPDIR ?? os.tmpdir()/claude-<uid>`, slug = basename of dirname of `caller_transcript_path ?? transcript_path`, fallback `repoRoot().replace(/[/.]/g,'-')`), `taskDirOutputs` (live `*.output` file re-list per stillness sample), `holderPids` (/proc scan: cwd/root symlink at-or-under target, or fd naming the target file / a directory handle at-or-under a directory target; self+ppid excluded; null when /proc unreadable so proofs fail closed), `sessionWorker` (agent_id -> unbound_agent_id -> recoverForkedReceipt; refused -> STOP_EXCLUDED_WORKER_UNRESOLVED).
  - `closeEndedSession`: proofs in brief order (worker -> task dir exists/unheld -> per-shell output exists/unheld -> stillness over window targets + task-dir outputs -> closeSessionEndedAttempt with pre-stillness identity snapshot and terminal_snapshot from recordDeclaredRoots). rejected -> STOP_EXCLUDED_ATTEMPT_REPLACED exit 1; closed -> success line naming session + killed run, exit 0. All refusals are StopRefusals thrown before the single write, so hook state is byte-identical.
  - Already-confirmed early return is attempt-aware: `terminationForAttempt(readHookState(true), windowKey, dispatch)`.
  - Unknown task id under `--session-ended` reports STOP_EXCLUDED_WORKER_UNRESOLVED (a dead-session close's first proof is naming the worker); without the flag keeps STOP_EXCLUDED_UNKNOWN_TASK.

## Tests run
- `akrogon run-check --name u2-session-close -- bun test --isolate ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/workflow/scripts/dispatch-costs-route.test.ts`
  - `check u2-session-close: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-u2-session-close-1793714312552-3756646.log` — 40 pass, 0 fail.
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
  - `check u2-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-u2-typecheck-1793714317248-3759413.log`
- Earlier failing iteration (evidence of fix, not part of final state): `check u2-session-close: 1 ...check-u2-session-close-1793714195020-3720824.log` (2 fails: SESSION_HELD precedence, WORKER_UNRESOLVED for unresolvable id).

## Known limitations
- The fd-based holder scan only counts an fd that is a *file* handle on the exact target or a *directory* handle at/under it. A deleted file held open (` (deleted)` links) does not resolve through stat and is not counted; acceptable since deleted outputs cannot be written further by name.
- An fd opened on the task directory itself is a directory handle and does hold it (correct: traversal capability).
- `sessionTasksDir` trusts `caller_transcript_path`/`transcript_path` as recorded; a stale stamp relocates the slug and the close refuses STOP_EXCLUDED_TASK_DIR_MISSING (fail closed).

## Unverified criteria
- None. All nine acceptance criteria are covered by the green suite; byte-identical-on-refusal is asserted by the held/missing-output/unresolved tests.
