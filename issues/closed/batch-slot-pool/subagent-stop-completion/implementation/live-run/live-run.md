# Live run: subagent stop completion (brief-4)

Date: 2026-09-18. Host: `claude` 2.1.276 (Claude Code). Worktree base green at `b6409209f`.
Consumer: `.temp/live-consumer/` in this worktree (scratch, not shipped). Hooks under test are the
worktree `.claude/hooks/` TypeScript files, invoked via absolute `bun` commands in the consumer
`settings.json`.

## Consumer layout

- `.claude/settings.json`: `PreToolUse`/`PostToolUse`/`PostToolUseFailure` match `Skill`;
  `SubagentStop` has no matcher. Each runs `bun "<worktree>/.claude/hooks/.../<hook>.ts"`, timeout 8s.
- `.claude/skills/test-live-batch/SKILL.md`: `context: fork`, `agent: general-purpose`,
  `background: true`, `allowed-tools: [Read, Write]`, `output-type: log`. Reads handoff, writes
  `outputs.log_path` with frontmatter `skill: test-live-batch`, `status: success`, body
  `DONE / Log <path> / Coverage complete`.
- `.claude/skills/test-live-slow/SKILL.md`: same frontmatter; reads handoff 15 extra times
  sequentially, then writes log. Used for the TaskStop variant.
- `.claude/skills/test-live-fail2/SKILL.md`: same frontmatter plus a failing bang line
  `` !`cat /nonexistent-file-xyz-12345` `` so skill load fails. (A bad `agent:` name did NOT
  fail; the host ran it as `general-purpose`.)
- `.spec/orchestrator/handoffs/live-001.json` (`test-live-batch` ->
  `/.spec/testing/logs/test-live-batch/live-001.md`), `live-slow.json` (slow skill),
  `live-fail2.json` (fail2 skill). Each `mode: direct`, `user_confirmation.proceed: true`.
- `.spec/config.md` copied from `.claude/workflow/.spec-template/config.md`; schemas copied
  for `operator-invariant` and `lens-connector-handoff`.

## Capture

- Hook stdin capture: `TAMDOMA_CAPTURE_HOOK_STDIN=1` writes
  `.temp/hook-capture/<event>-<id>.json` (`pretool-<tool_use_id>`, `posttool-<tool_use_id>`,
  `subagentstop-<agent_id>`, `posttool-failure-<tool_use_id>`) via `captureHookStdin`, wired
  into the four Skill hooks.
- Skill response capture: `TAMDOMA_CAPTURE_SKILL_RESPONSE=1` writes
  `.temp/skill-response-capture/<tool_use_id>.json` (posttool receipt echo, used to confirm
  receipt shape at bind time).
- Each run below was cleaned first (`rm -rf` hook-state, captures, target log), then the
  surviving `.temp/hook-capture/*.json`, `.temp/skill-response-capture/*.json`,
  `.spec/orchestrator/.hook-state.json`, and written log were copied to `run-*/` here.
- Payload files in `run-*/` are verbatim host JSON. No secrets (session/agent/tool IDs and
  repo paths only; paths are fine per brief).

## Run A: print-mode fork, reversed order (run-a/)

Session `4c0f7175-89b7-496a-ad8a-5be3bff6bf3f`.

Command in `.temp/live-consumer`:

```bash
TAMDOMA_CAPTURE_HOOK_STDIN=1 TAMDOMA_CAPTURE_SKILL_RESPONSE=1 claude -p 'Invoke the Skill tool with skill "test-live-batch" and args "/.spec/orchestrator/handoffs/live-001.json". Then stop.' --dangerously-skip-permissions
```

Events fired (verbatim `hook_event_name`, in arrival order): `PreToolUse`, `SubagentStop`,
`PostToolUse`. The stop arrived ~25ms before the receipt (reversed).

Receipt (`PostToolUse.tool_response`): `{success: true, commandName: test-live-batch,
status: forked, agentId: a794bd9895fe2f24d, result: "DONE\nLog
/.spec/testing/logs/test-live-batch/live-001.md\nCoverage complete"}`, `duration_ms: 7674`.
No `background` field in `-p` mode. This exposed a bug: `asForkedReceipt` required
`background === true`, so the first run misclassified the receipt as sync and left the stop
pending. Fixed to accept forked by `status` with `background` optional; rerun is the saved
artifacts.

Stop (`SubagentStop`): `agent_id: a794bd9895fe2f24d`, `agent_type: general-purpose`,
`last_assistant_message: "DONE\nLog /.spec/testing/logs/test-live-batch/live-001.md\nCoverage
complete"`.

Outcome: pretool opened the window; early stop held (`pending_skill_stops`); receipt drained
the held stop and completed. Final dispatch has `agent_id`, `claimed_at`, `completed_at`,
`notice_pending: true` with `notice_line: "Batch live-001 complete"`; window closed; log
written; `git_queue` has 2 entries (commit, merge). Matches design reversed-order path.

## Run A2: interactive fork, normal order (run-a2/)

Session `ea7a8be8-c369-42f3-8ac0-d460177afcf0`. Proves normal order with `background: true`.

```bash
tmux new-session -d -s live-a2 -c $PWD "TAMDOMA_CAPTURE_HOOK_STDIN=1 TAMDOMA_CAPTURE_SKILL_RESPONSE=1 claude --dangerously-skip-permissions"
# wait for prompt, then:
tmux send-keys -t live-a2 'Invoke the Skill tool with skill "test-live-batch" and args "/.spec/orchestrator/handoffs/live-001.json". Then stop.' Enter
# wait ~15s for worker (8s) + stop, then:
tmux send-keys -t live-a2 '/exit' Enter
```

Events: `PreToolUse`, `PostToolUse` (immediate, `duration_ms: 9`), `SubagentStop` (~8s later).
Receipt: `{..., status: forked, background: true, agentId: a7df8d8a63f0fa4e9, result: "Running
in the background as @test-live-batch"}`. Stop: `agent_id: a7df8d8a63f0fa4e9`,
`last_assistant_message: "DONE\nLog /.spec/testing/logs/test-live-batch/live-001.md\nCoverage
complete"`. Two unrelated foreign `SubagentStop` events were also captured and held
(`ac89c4236efd69fd9`, `a978a35d7b7e92c1a`); they did nothing to this dispatch.

Outcome: receipt kept the window open and bound `agent_id`; stop later closed the window and
completed with `notice_pending`, log, and `git_queue` 3 (branch, commit, merge). Matches
design normal-order path and both receipt shapes (with/without `background`).

## Run B: launch failure (run-b/)

Session `7e3ecaab-7834-43b8-a665-1e9105acf266`.

```bash
TAMDOMA_CAPTURE_HOOK_STDIN=1 TAMDOMA_CAPTURE_SKILL_RESPONSE=1 claude -p 'Invoke the Skill tool with skill "test-live-fail2" and args "/.spec/orchestrator/handoffs/live-fail2.json". Then stop.' --dangerously-skip-permissions
```

Events: `PreToolUse`, then `PostToolUseFailure` (verbatim). No `PostToolUse`, no
`SubagentStop`, no agent. Failure payload has `hook_event_name: PostToolUseFailure`, `error`
(skill load failure from the bad bang), `is_interrupt: false`.

Outcome: pretool opened the window; failure hook closed it with `claimed_at`/`completed_at`,
no `agent_id`, no log read, `git_queue` empty. Matches design launch-failure path. No event-name
mismatch: `PostToolUseFailure` exists and fires.

## Run C: TaskStop on running fork, no SubagentStop (run-c/)

Session `1d0642fb-2dd9-4968-aae0-6fc99201e4cf`. Worker `a87320bf6d08095bc`.

```bash
tmux new-session -d -s live-taskstop2 -c $PWD "TAMDOMA_CAPTURE_HOOK_STDIN=1 TAMDOMA_CAPTURE_SKILL_RESPONSE=1 claude --dangerously-skip-permissions"
tmux send-keys -t live-taskstop2 'Invoke the Skill tool with skill "test-live-slow" and args "/.spec/orchestrator/handoffs/live-slow.json". The moment it returns a forked background receipt, immediately use TaskStop with the task_id from the receipt to stop it. Then report status.' Enter
# observed: Skill -> forked background:true agentId:a87320bf... -> TaskStop task_id:test-live-slow
# -> "Successfully stopped task:a87320bf...", pane "Stop Task ... stopped", worker "killed"
tmux send-keys -t live-taskstop2 '/exit' Enter
```

Events for the Skill: `PreToolUse`, `PostToolUse` with `{status: forked, background: true,
agentId: a87320bf6d08095bc, result: "Running in the background as @test-live-slow"}`,
`duration_ms: 12`. Then TaskStop killed the worker (transcript: worker did one `Read` of the
handoff, got its result, then stopped; no log written). No `SubagentStop` for `a87320bf6d08095bc`
was captured, neither within 30s nor after clean `/exit`. The only captured `SubagentStop`
is unrelated foreign `a794123a79d91e524` (held, `last_assistant_message` about checking handoff
status). Final `hook-state-final.json`: window still open, dispatch has `agent_id` but no
`claimed_at`/`completed_at`, no log, foreign pending stop only.

Outcome: mismatch. The design step assumed TaskStop -> `SubagentStop` -> dispatch completed
(killed-run cleanup before grant expiry). Measured: TaskStop stops the worker but fires no
`SubagentStop` in 2.1.276, so the dispatch leaks (window open until TTL, no completion). This
run records the actuals; it does not claim completion. Criterion 2(c) is therefore not verified
as written; see report Unverified.

## Run D: TaskStop on running fork completes via TaskStop hook (run-d/)

Session `0ddee691-9f98-40b6-ab78-02eb94029266`. Worker `adb933afa7ff0fc87`.
Repeat of run-c with the new `PostToolUse` matcher `TaskStop` ->
`posttool-taskstop-skill.ts` registered in the consumer settings.

```bash
cd .temp/live-consumer && rm -rf .spec/orchestrator/.hook-state.json* .temp/hook-capture .temp/skill-response-capture .spec/testing/logs/test-live-slow/live-slow.md
tmux new-session -d -s live-rund -c $PWD "TAMDOMA_CAPTURE_HOOK_STDIN=1 TAMDOMA_CAPTURE_SKILL_RESPONSE=1 claude --dangerously-skip-permissions"
tmux send-keys -t live-rund 'Invoke the Skill tool with skill "test-live-slow" and args "/.spec/orchestrator/handoffs/live-slow.json". The moment it returns a forked background receipt, immediately use TaskStop with the task_id set to the agentId value from the receipt to stop it. Then report status.' Enter
# observed: Skill -> forked background:true agentId:adb933afa7ff0fc87 -> TaskStop -> pane
# "Agent /test-live-slow ... was stopped by Claude", worker "killed", report "Task id:
# adb933afa7ff0fc87, Final status: killed"
# waited 30s for a late SubagentStop, then:
tmux send-keys -t live-rund '/exit' Enter
```

Events in arrival order (capture mtimes): `PreToolUse`, `PostToolUse` with `{status: forked,
background: true, agentId: adb933afa7ff0fc87}`, `duration_ms: 14`; then `PostToolUse` with
`tool_name: TaskStop`, `duration_ms: 2` (~2s later); then one foreign `SubagentStop`
`a6aa17f80c1586d47` (held, ~5s later). No `SubagentStop` for `adb933afa7ff0fc87` within
30s or at session end: the run-c finding holds in 2.1.276.

Real TaskStop payload (verbatim, `taskstop-*.json`): `tool_input: {task_id:
"test-live-slow"}` — the model passed its own fuzzy label, not the agent id, despite the
prompt asking for the receipt `agentId` value. The true identity is in `tool_response`:
`{message: "Successfully stopped task: adb933afa7ff0fc87 (/test-live-slow
/.spec/orchestrator/handoffs/live…)", task_id: adb933afa7ff0fc87, task_type:
local_agent, command: "/test-live-slow /.spec/orchestrator/handoffs/live…"}`. Note the
space after `task:` in `message`; the hook's `task:` pattern allows whitespace, and the
direct `tool_response.task_id` field is the primary match key.

Outcome: the TaskStop hook resolved `tool_response.task_id` to the dispatch and ran the
shared `completeDispatch` killed-run path. Final `hook-state-final.json`: window closed,
dispatch has `agent_id`, `claimed_at`, `completed_at`, `notice_pending: true` with
`notice_line: "Batch live-slow complete — log:
/.spec/testing/logs/test-live-slow/live-slow.md"`; no log written, no `pending_log_reads`,
no `git_queue` (no progression). The run-c leak is closed: terminal cleanup observed before
grant expiry.

## Files here

- `run-a/`: `pretool-*.json`, `posttool-*.json` (forked, no background), `subagentstop-*.json`,
  skill-response echo, `hook-state-final.json`, `log-live-001.md`.
- `run-a2/`: same set with `background: true` receipt and normal order.
- `run-b/`: `pretool-*.json`, `posttool-failure-*.json` (`PostToolUseFailure`), `hook-state-final.json`.
- `run-c/`: `pretool-*.json`, `posttool-*.json` (`background: true`), foreign
  `subagentstop-*.json` (not the worker), skill-response echo, `hook-state-final.json`
  (window open, dispatch incomplete). Proves absence of worker stop.
- `run-d/`: `pretool-*.json`, `posttool-*.json` (`background: true`),
  `taskstop-*.json` (real TaskStop payload), foreign `subagentstop-*.json` (not the worker),
  skill-response echo, `hook-state-final.json` (window closed, dispatch completed via the
  TaskStop hook, no log, no progression). Proves the leak is closed.
- `live-run.md`: this file.

Teardown: interactive sessions exited via `/exit`; `tmux` servers stopped. Consumer left in
`.temp/live-consumer/` for inspection; only `run-*/` + this `live-run.md` are the shippable
artifacts for `implementation/live-run/`.
