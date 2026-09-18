# Brief 1: subagent-stop-completion — spawn-level test file (red)

## 1. Goal

Write `.claude/hooks/tests/subagent-stop-completion.test.ts`, the spawn-level suite covering plan decisions D2-D6 (forked receipt, SubagentStop completion, reversed order, idempotency, launch failure, sync path unchanged). The implementation does not exist yet — this file is expected to fail (red) until brief-2 lands. Plan: `issues/open/batch-slot-pool/subagent-stop-completion/plan.md` in the registered checkout (read it; do not edit it).

## 2. Numbered acceptance criteria

1. File exists at `.claude/hooks/tests/subagent-stop-completion.test.ts`, uses the temp-root spawn-harness pattern copied from `declared-output-window.test.ts` (TEMP_ROOT mkdtemp, `CLAUDE_PROJECT_DIR`/`setTestSpecRoot` rebind, fixture skills + handoffs written under TEMP_ROOT, `spawnSync('bun', [hookPath])` with JSON stdin, `clearStateArtifacts`/`readState` helpers, `afterAll` cleanup).
2. Cases cover, each asserting observable state (window presence in `active_declared_output_windows`, `skill_dispatches`, `pending_skill_stops`, `pending_log_reads`, `pending_halt`, `git_queue` length):
   a. Forked receipt `{status:"forked", agentId:"a1", background:true}` in `tool_response` → window stays open, dispatch record bound with `agent_id`, no `pending_log_reads`, no `git_queue` entries.
   b. SubagentStop `{session_id, agent_id:"a1"}` after binding → that window closed, `claimed_at`/`completed_at` set, log read recorded, `git_queue` non-empty (direct-mode progression); a sibling dispatch's window stays open.
   c. Reversed order: SubagentStop before the PostToolUse receipt → `pending_skill_stops` holds it; receipt then drains it and completes.
   d. Duplicated SubagentStop → second call is a no-op (no second `git_queue` growth, `completed_at` unchanged).
   e. SubagentStop for an unknown `agent_id` → no window closed, no dispatch claimed; held stop prunes after TTL (assert via a `received_at` backdated entry or the prune helper).
   f. Stop with no log on disk → non-success: no `git_queue` growth, killed-run clearing path (pending-log entries cleared).
   g. Stop with a residue/partial log plus `last_assistant_message` containing `HALT:` or `status: failed` → veto: `pending_halt` set or no `git_queue` growth as the sync path does today.
   h. PostToolUseFailure `{tool_name:"Skill", tool_input:{skill,args}, tool_use_id, tool_response:{error:...}}` on a dispatch with no `agent_id` → window closed, completion claimed, no progression.
   i. Synchronous return (`tool_output` string, no `tool_response` object) → today's terminal path unchanged: window closed, pending log read set, `git_queue` grows.
3. Red evidence: run the file now; the forked-receipt and SubagentStop cases must fail (hooks/files absent). Paste the failing output in the report.
4. No edits outside the one new test file.

## 3. Read-first list

- `.claude/hooks/tests/declared-output-window.test.ts` — copy this harness pattern exactly (fixture skills, `runPretool`/`runPosttool`/`runWriteLane` spawn helpers, state readers).
- `.claude/hooks/tests/harness/temp-project-root.ts` and `harness/run-hook.ts` — existing helpers if they fit better than copying.
- `.claude/hooks/posttool/posttool-skill.ts:455-520` — the terminal block the tests exercise.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — window state shape (`active_declared_output_windows` keyed by normalized handoff path).
- `issues/open/batch-slot-pool/subagent-stop-completion/plan.md` — Interfaces section for `skill_dispatches`/`pending_skill_stops` field names.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One new file: `.claude/hooks/tests/subagent-stop-completion.test.ts`.

State shapes the tests read (from plan Interfaces; implementation lands in brief-2):

```ts
skill_dispatches?: Record<string, {
  session_id: string; tool_use_id?: string; skill: string;
  handoff_path: string; log_path: string; window_key: string;
  agent_id?: string; task_id?: string; opened_at: number;
  claimed_at?: number; completed_at?: number;
  failure_evidence?: string; notice_pending?: boolean; notice_line?: string;
}>
pending_skill_stops?: Record<string, {
  session_id: string; agent_id: string; received_at: number;
  last_assistant_message?: string;
}>
```

Hook entry points exercised by spawn: `pretool/pretool-skill.ts`, `posttool/posttool-skill.ts`, `posttool/subagentstop-skill.ts`, `posttool/posttool-failure-skill.ts` (last two do not exist yet — spawn failures are the expected red).

Payloads: PreToolUse/PostToolUse stdin `{tool_name:"Skill", tool_input:{skill,args}, tool_output|tool_response, session_id, tool_use_id}`; SubagentStop stdin `{session_id, agent_id, agent_transcript_path?, last_assistant_message?}`; PostToolUseFailure stdin `{tool_name:"Skill", tool_input, tool_use_id, tool_response:{...}}`.

## 5. Do-not, reasons and exceptions

- Do not implement any hook code — brief-2 owns it; tests must fail red now.
- Do not edit `declared-output-window.test.ts`, `hook-syntax.test.ts`, or settings.json — separate scope.
- Do not write into the worktree's `issues/` tree — artifacts live in the registered checkout only; the worktree copy is stale.
- Do not mock the hook internals — spawn real hook processes per the harness pattern.
- Return a mismatch with evidence instead of changing scope or inventing different state field names; the exception is a revised brief from B.

Restated: implement nothing, edit no other test or settings file, keep artifacts out of `issues/`, spawn real hooks, and escalate conflicts as mismatches rather than improvising.

## 6. Ordered steps

1. Read `declared-output-window.test.ts` fully; copy its harness skeleton (TEMP_ROOT, fixture skills, spawn helpers, state readers).
2. Write the test file covering criteria 2a-2i. Criterion: every case asserts state, not stdout wording.
3. Run `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts`; paste the red output (expected: forked-receipt/stop/failure cases fail).
4. Run the section-7 command; paste results.

Advisory size: 1 file, under 25 turns.

## 7. Commands

```bash
AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts
```

## 8. Done-when, evidence and report

The test file exists, covers 2a-2i, and its red run is pasted. `hooks:parity`/`contracts:verify` results pasted (they do not run this file; green or pre-existing failures noted).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
