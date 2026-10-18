# Sub-brief U1 — denial core (hook-state-core, hook-state-tracking, hook-state, posttool-taskstop, posttool-failure)

## 1. Goal

Implement the denied-dispatch retirement core, plan decisions D1–D9 minus the
two call sites (owned by U2/U3): the `toolDenialKind` transcript sensor, the
caller fields on `SkillDispatch`, the `deriveAgentTranscriptPath` move, the
`reconcileDeniedDispatchesInState` mutation and its strict wrapper
`reconcileDeniedDispatches`, `preserveAttemptRecord`'s not-started carry,
and `resolveDispatchByToolUse`'s new session parameter.

## 2. Numbered acceptance criteria

1. `deniedToolUseKind(transcriptPath, toolUseId)` returns the stamped kind of
   the first JSONL entry whose `message.content` holds a `tool_result` block
   with `tool_use_id` matching; null when the file is unreadable or unstamped.
2. `reconcileDeniedDispatchesInState(state, input)` retires an unfinished
   stamped record into `attempt_records` as `{ not_started: 'denied',
   denial_kind }`, deletes that window key's `skill_dispatches` and
   `active_declared_output_windows` entries, and deletes the
   `slot_dispatches` claim at `session_id + ':' + skill` only when record
   and claim `tool_use_id` are equal strings. Returns
   `{ retired: number; conflicts: { key; kind }[] }`.
3. A stamped record carrying `forked` (any value), `agent_id`, `task_id`,
   `claimed_at` or `completed_at` is kept and reported as a conflict
   (`emit('WARN', 'denied-dispatch-conflict', ...)` + report entry).
4. `reconcileDeniedDispatches(sessionId, { transcriptPath, agentId })` wraps
   the in-state mutation under `mutateHookStateStrict`, `sessionId` null →
   no-op.
5. `resolveDispatchByToolUse('tu', 'sess')` matches session + tool_use_id;
   `sessionId === null` keeps old unscoped behavior.
6. `AttemptRecord` gains `not_started?: 'denied'` and `denial_kind?: string`;
   `preserveAttemptRecord(state, key, record, extra?)` carries them.
7. `SkillDispatch` gains `caller_agent_id?: string`,
   `caller_transcript_path?: string`; `DispatchIdentity` gains
   `caller_agent_id`/`caller_transcript_path` and
   `openDeclaredOutputWindow` stores them on new records.
8. `deriveAgentTranscriptPath` is exported from `hook-state-tracking.ts` and
   re-exported via `hook-state.ts`; `posttool-taskstop-skill.ts` imports it
   from the facade and keeps its deleted local copy gone.
9. `posttool-failure-skill.ts` passes `hookData.sessionId` to
   `resolveDispatchByToolUse`.

## 3. Read-first

- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u1/.claude/hooks/infrastructure/hook-state-tracking.ts` — records, `preserveAttemptRecord`, `resolveDispatchByToolUse`, `abandonDeclaredOutputWindow` (deletes without preserving: NOT the retirement).
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u1/.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `AttemptRecord`, `mutateHookStateStrict`.
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u1/.claude/hooks/infrastructure/effort-evidence.ts` — transcript entry shape (`toolDenialKind` sits on the OUTER entry; `message.content[].tool_result.tool_use_id` matches).
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u1/.claude/hooks/posttool/posttool-taskstop-skill.ts:102-107` — the derivation to move.
- `/home/ivan/.akrogon/worktrees/framework/denied-dispatch-u1/.claude/hooks/infrastructure/hook-state.ts` — facade re-exports.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

Accepted kinds (exact set): `permission-rule`, `user-rejected`,
`automode-blocked`, `automode-unavailable`, `automode-parsing-error`.
`interrupted`, `cancelled`, and no stamp: keep the record, today's behavior.

Calling transcript per record: `caller_transcript_path`, else
`input.transcriptPath` fallback (pre-change records), else skip.
`caller_agent_id`, else `input.agentId`, →
`deriveAgentTranscriptPath(transcript, session, agentId)`; absent → the main
transcript. The stamped entry's `sessionId` must equal `record.session_id`.
Skip a record without `tool_use_id` or without any resolvable transcript.

## 4. Change list and interfaces

- `hook-state-core.ts`: `SkillDispatch.caller_agent_id?: string`,
  `caller_transcript_path?: string`; `AttemptRecord.not_started?: 'denied'`,
  `denial_kind?: string`.
- `hook-state-tracking.ts`: everything above; export `DENIED_DISPATCH_KINDS`
  (or a private const), `deniedToolUseKind`, `deriveAgentTranscriptPath`,
  `reconcileDeniedDispatchesInState`, `reconcileDeniedDispatches`; extend
  `DispatchIdentity` and `openDeclaredOutputWindow`'s record construction;
  extend `preserveAttemptRecord` with an optional 4th arg
  `{ not_started: 'denied'; denial_kind: string }`; extend
  `resolveDispatchByToolUse(toolUseId, sessionId)`.
- `hook-state.ts`: re-export the four new symbols.
- `posttool-taskstop-skill.ts`: delete local `deriveAgentTranscriptPath`,
  import from `../infrastructure/hook-state`.
- `posttool-failure-skill.ts`: pass `hookData.sessionId` at line ~73.

No prerequisite worker output; this is wave 1. You own exactly the five
files above; `pretool-skill.ts`, `declared-output-window.ts` and
`advance-phase.ts` belong to later units — do not touch them.

## 5. Do-not

- Do not write or edit any test file (they are committed and locked; a red
  or wrong planned test is a mismatch back to A).
- Do not touch `pretool-skill.ts`, `declared-output-window.ts`,
  `advance-phase.ts`, `stop-excluded-worker.ts`, `isNeverForked`, the TTL,
  or PermissionDenied handling (design exclusions).
- Do not copy `deriveAgentTranscriptPath` instead of moving it.
- Do not widen `abandonDeclaredOutputWindow` or reuse it as the retirement
  (it preserves nothing and releases no slot — design R2).
- Interfaces are plan-locked: a needed signature change returns a mismatch
  with evidence; only a revised brief authorizes it.
- Session match: `input.sessionId` string filters to that session; the
  stamped entry's `sessionId` must equal `record.session_id`.

## 6. Ordered steps

1. `hook-state-core.ts`: add the four optional fields.
2. `hook-state-tracking.ts`: `deriveAgentTranscriptPath` (moved verbatim),
   `deniedToolUseKind` (streaming line scan, stop at first hit),
   `reconcileDeniedDispatchesInState`, `reconcileDeniedDispatches`,
   `DispatchIdentity` + record construction, `preserveAttemptRecord` extra,
   `resolveDispatchByToolUse` session param.
3. `hook-state.ts`: re-exports.
4. `posttool-taskstop-skill.ts`: import the derivation, delete the local.
5. `posttool-failure-skill.ts`: pass the session id.
6. Run the commands below; fix failures inside your five files.

~4 files, under 30 turns.

## 7. Commands

```bash
cd /home/ivan/.akrogon/worktrees/framework/denied-dispatch-u1
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun run hooks:typecheck
bun test --timeout=60000 ./.claude/hooks/tests/close-attempt-records.test.ts
```

Keep output through `akrogon run-check --name u1-<label> -- <cmd>`.

## 8. Done-when, evidence, report

The retirement test in close-attempt-records.test.ts is green and
typecheck passes. Commit only your five files (no tests, no issues/).
Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <or none>
