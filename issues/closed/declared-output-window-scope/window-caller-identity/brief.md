# Brief: window-caller-identity

## What
The `orchestrator-write` guard admits a Write into a skill output tree only when a live declared-output window covers the path and the hook input carries a non-empty `agent_id`. A Write with no `agent_id` (the main session) into a skill output tree is refused whether or not a window is open, and the block message names the missing field. Worker writes inside their window keep working. The leaf begins with a live capture on the installed CLI proving that a forked worker's Write hook input carries `agent_id`; if it does not, the leaf halts and reports the captured shape instead of shipping the rule.

## Why
`validate-orchestrator-work.ts:306-317` admits any Write under a live window's `deliverable_dir` regardless of who issues it. Seed #32 saw the orchestrator write `core-pages/services.md` because a worker's window still covered the directory. SubagentStop completion (#30, leaf `subagent-stop-completion`) closes windows on time, but the rule still lets an orchestrator write pass during any live window, so the guard's verdict depends on session history.

## Done-criteria
1. A captured PreToolUse stdin from a real forked skill worker's Write on Claude Code 2.1.276 is committed under `.claude/hooks/tests/fixtures/` (secrets and business content stripped) and shows `agent_id`; a captured main-session Write shows no `agent_id`. Both interactive and `claude -p` are captured.
2. `hook-logger.ts` `readHookStdinJson` parses `agent_id` and `agent_type` into typed nullable fields beside `sessionId`.
3. `validateWritePath` admits a skill-output Write only when `matchDeclaredOutputWindow` is true and `agent_id` is a non-empty string; otherwise the block message includes `caller=main` or `caller=<agent_id>` and `windows=<list>`.
4. Tests in `.claude/hooks/tests/` cover: worker write with agent_id inside window admitted; worker write outside every window blocked; main-session write inside a live window blocked; main-session write with no window blocked; orchestrator-owned paths unaffected.
5. `bun run hooks:parity && bun run contracts:verify` pass.

## Credentials
None.
