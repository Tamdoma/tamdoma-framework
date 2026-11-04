# Review A — dead-session-close

Base `77206757568c265027fca044f970fc0e40d700df`. Reviewed head `ab2c97db02` (5 commits, 10 files, +878/−81).

## Evidence

- `akrogon verify` green on `ab2c97db02` (implementer's receipt).
- `akrogon run-check --name dead-close-proof` → `check dead-close-proof: 0`, 172 pass / 0 fail, log `implementation/check-dead-close-proof-1793714398781-3812074.log` — covers all four done-criteria.
- Diff read in full: `git diff 7720675756..HEAD`.
- No other `termination_records` reader survives unbound (grep over `.claude/`): only tests, the three ledger call sites, `advance-phase` (both bound now), `stop-excluded-worker` (bound), `preserveAttemptRecord` (bound).
- `.claude/hooks/AREA.md` added bullet names `hook-state-tracking.ts` and `terminationForAttempt` — both exist at head; file is 38 lines with the required sections.
- Test-Change trailers on `5155ebac98` cover all three touched test files; no test file changed after that trailer commit (implementation commits touch no tests).

## Findings

### Fix F1 — `sessionTasksDir` derives the project slug wrong for agent-lane transcripts

- **Source (realistic, traced):** a dispatch admitted by a nested agent. `deriveAgentTranscriptPath` (hook-state-tracking.ts:75) resolves the caller's transcript for an agent-lane call to `~/.claude/projects/<slug>/<session>/subagents/agent-<caller>.jsonl`, and `callingTranscriptPath`/`recordTranscriptPath` stamp exactly that onto `record.transcript_path`/`record.caller_transcript_path`. `sessionTasksDir` (stop-excluded-worker.ts) computes `slug = basename(dirname(transcript))` → `'subagents'`, so the task dir becomes `<tmp>/subagents/<session>/tasks`.
- **Consequence today:** for every dispatch record admitted by a subagent caller, `--session-ended` looks for `.../subagents/<session>/tasks`, which never exists, so the close refuses `STOP_EXCLUDED_TASK_DIR_MISSING` forever. That record class is unreachable by the leaf's own fix: the unfinished record keeps blocking re-dispatch and `enter-blueprint` — the exact stale-dispatch deadlock the leaf removes. Fail-closed so nothing unsafe, but the criterion-1 outcome "the close writes and the record stops blocking" is unreachable for a real record class.
- **Fix:** derive the slug from the projects-dir convention — the path component after `projects/` when present (`transcript.split('/').at(projectsIdx + 1)`), else `basename(dirname(transcript))`, else `repoRoot().replace(/[/.]/g, '-')`.
- **Criterion hit:** done-criterion 1/2 (close must close or refuse; for this record class it can only refuse) — a named scenario, no separate source needed beyond the traced input above.

### Nit N1 — `WORKER_UNRESOLVED` for an unknown task id under `--session-ended`

- Unknown task id prints `STOP_EXCLUDED_WORKER_UNRESOLVED` instead of `STOP_EXCLUDED_UNKNOWN_TASK`. Deliberate per the worker report ("the close's first proof is naming the worker") and consistent with criterion 2's "names the missing proof". Deferred: same exit code, the message still names the id.
- **Promotion evidence:** an operator-facing doc or test pinning `UNKNOWN_TASK` as the unknown-id contract.

### Nit N2 — the `WORKER_UNRESOLVED` CLI test exercises the dispatch-null path, not `sessionWorker`'s refused receipt

- `session-ended close refuses when the worker cannot be resolved` deletes `unbound_agent_id`/`unbound_task_id`, so `resolveDispatchByTaskId` returns null and the refusal comes from main's null-dispatch branch, not from `recoverForkedReceipt` returning `refused` inside `sessionWorker`. The unexercised branch is a record with `unbound_task_id` set (so the task resolves) + `tool_use_id` whose transcript can't yield a forked receipt. Deferred: both branches share the same code and write-nothing guarantee; the test name overclaims slightly.
- **Promotion evidence:** a real record observed in that shape, or a reviewer wanting branch-level coverage.

### Nit N3 — `finalizeDispatch` journal condition is broad

- `finalizeDispatch` preserves into `attempt_records` whenever *any* termination exists at the window key, including one bound to a different attempt. `preserveAttemptRecord` is idempotent and `terminationForAttempt` bounds the copy, so the journaled record is correct, just earlier than needed. Deferred: state growth is one TTL-bounded object per terminating window.
- **Promotion evidence:** a consumer that misreads a journaled attempt for a terminated attempt (none found — readers key on `attempt`/`opened_at`).

## Behavior-vs-doc check

`.claude/hooks/AREA.md` bullets resolve (paths listed above exist). `stop-excluded-worker.ts`'s header documents the new flag accurately. No other doc describes this command — nothing stale.

## Verdict

`fix` — F1 is a wrong-behavior defect on a real record class with a criterion-named outcome it cannot reach.

Last operation: review-A.md written (1 Fix, 3 Nits)
Next: akrogon phase dead-session-close check.repair --slot A --verdict fix
