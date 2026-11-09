# Brief 1: personal-browser deny hook + settings registration

Worktree: `/home/ivan/.akrogon/worktrees/framework/worker-browser-deny-u1` (detached at leaf HEAD 53d39399d7).

## 1. Goal

Implement plan decisions D1–D5 for leaf `worker-browser-deny`: a project
PreToolUse hook that denies every `mcp__claude-in-chrome__*` call whose hook
payload carries `agent_id` (subagents/forks), while main-session calls (no
`agent_id`) pass silently. The deny is a tool error, never an empty or
success-shaped result.

## 2. Numbered acceptance criteria

1. A PreToolUse payload for `mcp__claude-in-chrome__<tool>` with `agent_id`
   exits 0 and prints `{"hookSpecificOutput":{"hookEventName":"PreToolUse",
   "permissionDecision":"deny","permissionDecisionReason":...}}` where the
   reason contains `personal-browser-forbidden`, the tool name, the agent_id,
   and `connectors/browser-automation`.
2. The same payload with `agent_id` absent or `""` exits 0 and prints nothing.
3. Unparseable stdin, missing `tool_name`, missing `tool_input`, or
   `hook_event_name` other than `PreToolUse` never yields an allow: exit
   non-zero with an error naming the fault (JSON/parse, `tool_name`,
   `tool_input`, or `PreToolUse` respectively).
4. `.claude/settings.json` has exactly one PreToolUse entry matching
   `mcp__claude-in-chrome__*` and only those names, with `onFailure: "block"`.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-logger.ts` — reuse `readRequiredHookStdinJson`, `emit`, `exitAllow`, `writeHookSpecificOutput`.
- `.claude/hooks/types/index.ts` — `HookSpecificOutput`, `HookOutput`.
- `.claude/hooks/pretool/pretool-read.ts` — style template for a standalone pretool handler.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-tool-boundary/slots/p1b/hook.ts` — the proven deny JSON shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/settings.json` — existing `hooks.PreToolUse` array.

## 4. Change list and needed interfaces

Files this unit owns (touch nothing else):

- `.claude/hooks/pretool/pretool-personal-browser.ts` — NEW handler.
- `.claude/hooks/types/index.ts` — add `permissionDecisionReason?: string` to `HookSpecificOutput`.
- `.claude/hooks/infrastructure/hook-logger.ts` — add optional `permissionDecisionReason?: string` to `writeHookSpecificOutput`'s payload parameter type (it already spreads `...payload` into the output, so only the type needs the field).
- `.claude/settings.json` — append one entry to `hooks.PreToolUse`:
  `{ "matcher": "^mcp__claude-in-chrome__.*$", "hooks": [{ "type": "command", "command": "bun \"$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-personal-browser.ts\"", "timeout": 5, "onFailure": "block" }] }`.
  Keep the existing entries and ordering; JSON must stay valid, no trailing commas.

Handler contract (D1, D4):

```text
res = await readRequiredHookStdinJson()
if !res.ok: console.error(`invalid hook payload: ${res.error.message}`); process.exit(1)
data = res.data
if data.raw.hook_event_name !== 'PreToolUse':
    console.error(`pretool-personal-browser: expected PreToolUse event`); process.exit(1)
if data.agentId !== null:
    reason = `personal-browser-forbidden: ${data.toolName} called by agent ${data.agentId}; use connectors/browser-automation (blepsis)`
    emit('BLOCK', 'personal-browser-forbidden', reason-ish message with meta {tool, agent_id})
    writeHookSpecificOutput('PreToolUse', { permissionDecision: 'deny', permissionDecisionReason: reason })
    process.exit(0)
exitAllow()   // no agent_id: silent pass
```

Do NOT re-check the `mcp__claude-in-chrome__` prefix in the handler (the
settings matcher guarantees it). Do NOT write to the block ledger for this
deny (D5). Do NOT use `readHookStdinJson` (it fails open).

## 5. Do-not, reasons and exceptions

- No edits to `readHookStdinJson` or other helpers beyond the
  `writeHookSpecificOutput` signature/type — other callers share them.
- No `permissions.deny`, no `ask`, no changes to other settings entries —
  locked design.
- No test edits — tests are committed already; a red or wrong planned test is
  a mismatch returned to A, never a test fix.
- No block-ledger write (D5); the stderr BLOCK line plus the JSON deny is the
  evidence.
- Restated: keep the diff to the four files above; return a mismatch with
  evidence instead of expanding scope, unless A sends a revised brief.

## 6. Ordered steps

1. `cd` to the worktree; `bun install --frozen-lockfile --backend=copyfile` (deps are NOT installed there).
2. Add `permissionDecisionReason?: string` to `HookSpecificOutput` in `.claude/hooks/types/index.ts` and to the payload type of `writeHookSpecificOutput` in `.claude/hooks/infrastructure/hook-logger.ts`.
3. Write `.claude/hooks/pretool/pretool-personal-browser.ts` per section 4.
4. Add the settings entry per section 4; keep valid JSON.
5. Run the targeted commands (section 7) through `akrogon run-check`.
6. Commit your chunk with message `feat(worker-browser-deny): deny subagent personal-browser calls` (or similar `feat(...)` form). Existing test files were committed already; if any diff accidentally touches a `*.test.ts` or fixture under `src/test-files.ts`'s rule, undo it — you must not edit tests.

Advisory size: ~4 files, under 20 turns.

## 7. Commands

Run each through `akrogon run-check --name u1-<label> -- <cmd>` from the
worktree root and cite the printed `check u1-<label>: <exit> <path>` lines:

- `bun test ./.claude/hooks/tests/pretool-personal-browser.test.ts` (all 6 must pass)
- `bun test ./.claude/hooks/tests/browser-hook-registration.test.ts` (all must pass)
- `bun run hooks:typecheck` (the new/changed files must typecheck)

## 8. Done-when, evidence and report

Done when: all section-7 commands exit 0 on your committed HEAD, criteria 1–4
hold, and the worktree has no uncommitted changes. Report back with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Plus the commit ID.
