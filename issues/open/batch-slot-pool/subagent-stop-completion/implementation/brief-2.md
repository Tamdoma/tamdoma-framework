# Brief 2: subagent-stop-completion — hook implementation (green)

## 1. Goal

Implement plan decisions D1-D6 and D9-registration: dispatch records beside windows, forked-receipt binding, shared `completeDispatch`, SubagentStop and PostToolUseFailure hooks, settings.json registration, hook-syntax registration. Plan: `issues/open/batch-slot-pool/subagent-stop-completion/plan.md` in the registered checkout — read Decisions, Interfaces, Implementation notes; do not edit it. Brief-1's test file `.claude/hooks/tests/subagent-stop-completion.test.ts` defines the expected behavior; make it green.

## 2. Numbered acceptance criteria

1. `skill_dispatches` and `pending_skill_stops` exist on `HookStateData` with the plan's field names; `preserveStrictOwnedState` preserves both across legacy `writeHookState` (implementation note 1).
2. `openDeclaredOutputWindow` writes the window and the dispatch record in one `mutateHookStateStrict`; `pretool-skill.ts` passes `sessionId` and `raw.tool_use_id` (when present) through `openDeclaredOutputAuthority`.
3. `posttool-skill.ts`: a `tool_response` object receipt `{status:"forked", background:true, agentId}` binds `agent_id`/`task_id`/`session_id` on the dispatch, drains a held pending stop (completing immediately if held), and exits via `drainAndExitAllow()` — no window close, gates, progression, pending-log, or HALT record. All other receipts run the unchanged terminal path through `completeDispatch`.
4. New `posttool/skill-completion.ts` exports `completeDispatch(dispatch | null, ctx)` per plan Interfaces: claim-first inside one strict mutation (`claimed_at` set → return), close window, then the extracted terminal block (log resolve, killed-run clearing, pending-log record, residue/HALT/failed veto from `toolOutput` or `terminalEvidence`, verification gates, `processVerifiedSkillCompletion`, `recordSkillHalt`), then `completed_at` + `notice_pending`/`notice_line` for background completions.
5. New `posttool/subagentstop-skill.ts`: tolerant stdin read; resolves `(session_id, agent_id)` → `completeDispatch` with `terminalEvidence = last_assistant_message`; unbound stop → `pending_skill_stops` + TTL prune; always exit 0.
6. New `posttool/posttool-failure-skill.ts`: resolves dispatch by `raw.tool_use_id` then normalized `tool_input.args`; no `agent_id` bound → `completeDispatch` with failure text as `terminalEvidence`; bound → record `failure_evidence`, defer to stop; unknown → exit 0.
7. `.claude/settings.json` registers `SubagentStop` (no matcher) and `PostToolUseFailure` (matcher `Skill`) entries pointing at the new files.
8. `hook-syntax.test.ts`: both new files added to `CRITICAL_HOOKS` and `ENTRYPOINT_HOOKS`.
9. `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` green; `declared-output-window.test.ts` still green; `bun run hooks:typecheck` clean.

## 3. Read-first list

- `issues/open/batch-slot-pool/subagent-stop-completion/plan.md` — Decisions D1-D6, Interfaces, Implementation notes (binding).
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — the spec; read every case before coding.
- `.claude/hooks/posttool/posttool-skill.ts:420-520` — extraction source; keep `drainAndExitAllow`, `closeSkillDeclaredOutputWindow`, `resolveExistingSkillLogPath`, `clearKilledSkillRun` semantics identical.
- `.claude/hooks/infrastructure/hook-state-tracking.ts:24-90` — strict-mutation pattern to copy for the new helpers.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData`, `preserveStrictOwnedState` (~:300).
- `.claude/hooks/infrastructure/hook-logger.ts` — `readHookStdinJson` (tolerant) vs `readRequiredHookStdinJson` (throws on missing tool_name — wrong for SubagentStop).
- `.claude/hooks/tests/hook-syntax.test.ts:24,167` — registration lists.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `PendingSkillStop` interfaces; `HookStateData` fields; `preserveStrictOwnedState` additions.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — extend `openDeclaredOutputWindow(normalizedHandoffPath, authority, now?, dispatch?: {session_id, tool_use_id?, skill, log_path})`; add `bindDispatchAgent`, `claimDispatch`, `finalizeDispatch`, `resolveDispatchByAgent`, `resolveDispatchByToolUse`, `holdPendingStop`, `drainPendingStop`, TTL prunes (unclaimed `opened_at + DECLARED_OUTPUT_WINDOW_TTL_MS`, claimed `completed_at + TTL`, stops `received_at + TTL`).
- `.claude/hooks/infrastructure/hook-state.ts` — export the new helpers and types.
- `.claude/hooks/pretool/declared-output-window.ts` + `pretool-skill.ts` — pass `{sessionId, toolUseId, skillName, logPath}` into the window open.
- `.claude/hooks/posttool/skill-completion.ts` — new; `completeDispatch` per criterion 4.
- `.claude/hooks/posttool/posttool-skill.ts` — D2 receipt branch before `closeSkillDeclaredOutputWindow(argsPath)`; sync path resolves dispatch by normalized `argsPath` and calls `completeDispatch`.
- `.claude/hooks/posttool/subagentstop-skill.ts`, `posttool/posttool-failure-skill.ts` — new entry files, `main()` + `if (require.main === module)` or top-level `main()` matching existing entry style; must exit 0 on the generic `{tool_name:"Read"}` payload (hook-syntax entrypoint check).
- `.claude/settings.json`, `.claude/hooks/tests/hook-syntax.test.ts` — registrations.

Signatures (from plan Interfaces):

```ts
completeDispatch(dispatch: SkillDispatch | null, ctx: {
  skillName: string; argsPath: string; handoff: ParsedHandoff | null;
  toolOutput?: string; terminalEvidence?: string;
}): void;
```

## 5. Do-not, reasons and exceptions

- Do not change synchronous-return behavior — the extracted block must be behavior-identical; `declared-output-window.test.ts` is the regression net.
- Do not call `writeHookSpecificOutput` from the new hooks and do not extend `HookEventName` — the operator line is the UserPromptSubmit drain (brief-3).
- Do not sweep foreign records — session-keyed maps, TTL prunes only (two sessions share the state file).
- Do not block in the new hooks — both always exit 0; they are observational.
- Do not edit the test file to make it pass — if a case encodes a wrong assumption, return a mismatch with evidence; the exception is a revised brief from B.
- Do not regenerate checksums.json — B owns it last.
- Do not touch `userprompt-controls.ts` or `parallel.md` — brief-3.
- Do not write into the worktree's `issues/` tree.

Restated: sync path behavior-identical, no new hook output types, no foreign-record sweeps, never block, never edit tests to fit code, no checksum regeneration, stay out of brief-3 files and `issues/`; conflicts come back as mismatches.

## 6. Ordered steps

1. `hook-state-core.ts` types + `preserveStrictOwnedState`. Criterion: typecheck clean.
2. `hook-state-tracking.ts` helpers + facade exports. Criterion: helpers mutate only own keys in one strict mutation.
3. `declared-output-window.ts` + `pretool-skill.ts` dispatch identity. Criterion: allowed dispatch persists record beside window.
4. `skill-completion.ts` extraction. Criterion: sync path behavior-identical.
5. `posttool-skill.ts` receipt branch + `completeDispatch` call. Criterion: forked receipt leaves window open, binds agent, drains held stop.
6. `subagentstop-skill.ts`, `posttool-failure-skill.ts`. Criterion: criteria 5-6.
7. `settings.json` + `hook-syntax.test.ts` registration. Criterion: `testConfiguredHookScripts` and entrypoint checks pass.
8. Run the section-7 commands; iterate to green.

Advisory size: 9 files, under 45 turns.

## 7. Commands

```bash
AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/hook-syntax.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

All criteria green with pasted output. Note any test-case corrections returned as mismatches.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
