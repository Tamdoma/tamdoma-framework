# Live run: window caller identity (brief-1)

Date: 2026-09-19. Host: `claude` 2.1.276 (Claude Code). Worktree base `2eb185364`.
Consumer: `.temp/live-consumer/` in worktree `window-caller-identity` (scratch, gitignored). Hooks under test are the worktree `.claude/hooks/` TypeScript files, invoked via absolute `bun` commands in the consumer `settings.json`.

## Consumer layout

- `.claude/settings.json`: `PreToolUse` matcher `Write|Edit` -> `bun "<worktree>/.claude/hooks/index.ts"`; `PreToolUse` matcher `Skill` -> `bun "<worktree>/.claude/hooks/pretool/pretool-skill.ts"`; `PostToolUse` matcher `Skill` -> `bun "<worktree>/.claude/hooks/posttool/posttool-skill.ts"`. Timeout 8s each.
- `.claude/skills/test-live-write/SKILL.md`: `context: fork`, `agent: general-purpose`, `background: true`, `allowed-tools: [Read, Write]`, `argument-kind: handoff`, `output-type: log`, inputs required `scope: string`. Body: read handoff at args path, Write `<deliverable_dir>/note.md` with `worker note`, Write `outputs.log_path` with frontmatter `skill: test-live-write`, `status: success`, body `DONE`, reply `DONE`.
- `.spec/orchestrator/handoffs/live-write.json`: `$schema: handoff-v1`, `id: live-write`, `mode: direct`, `skill: test-live-write`, `inputs.scope: fixture`, `outputs.log_path: /.spec/testing/logs/test-live-write/live-write.md`, `outputs.deliverable_dir: /.spec/testing/deliverables/test-live-write/`, `user_confirmation.proceed: true`.
- `.spec/config.md` copied from `.claude/workflow/.spec-template/config.md`; schemas copied for `operator-invariant` and `lens-connector-handoff`.
- Manual pretool check passed before live runs: Skill dispatch allowed, window opened on the handoff key, deliverable and `.temp` Writes allowed.

## Capture

- Hook stdin capture: `TAMDOMA_CAPTURE_HOOK_STDIN=1` writes `.temp/hook-capture/<event>-<id>.json` via `captureHookStdin`. Write lane uses event `pretool-write` (`index.ts`), Skill lane uses `pretool`/`posttool`.
- Manual wire check: `echo Write tu_test1 JSON | TAMDOMA_CAPTURE_HOOK_STDIN=1 CLAUDE_PROJECT_DIR=<scratch-with-.spec/config.md> bun .claude/hooks/index.ts` wrote `.temp/hook-capture/pretool-write-tu_test1.json` verbatim, exit 0.
- Each live run was cleaned first (`rm -rf` hook-state, captures, target log, deliverable dir, main note).
- Fixture mapping (content stripped to `"stripped"`, ids and paths kept): `worker-print.json` = print deliverable Write, `main-print.json` = print main Write, `worker-interactive.json` = interactive deliverable Write, `main-interactive.json` = interactive main Write. All four are verbatim host stdin otherwise.

## Print run (claude -p)

Session `1995ead5-0dec-4c67-9356-316e676e035a`. Worker `aca62a587d02e3675`.

Command in `.temp/live-consumer`:

```bash
TAMDOMA_CAPTURE_HOOK_STDIN=1 claude -p 'Invoke the Skill tool with skill "test-live-write" and args "/.spec/orchestrator/handoffs/live-write.json". After it returns, use the Write tool (not Bash) to Write the file .temp/main-note.md with content "main". Then stop. Do not use Bash for the file write.' --dangerously-skip-permissions
```

The `(not Bash)` clause is a prompt strengthening, not a scope change: the first print attempt (session `c57c7e6c`, worker `ad5fac26fc09d3e32`) followed the brief prompt verbatim but the model wrote `.temp/main-note.md` via Bash (`mkdir -p` + `printf`), so no main Write capture fired. The rerun forced the Write tool and produced the main capture.

Events (order from transcript + receipt duration; capture mtimes not preserved for this run): `PreToolUse` Skill, worker `PreToolUse` Write x2 (deliverable then log), `PostToolUse` Skill, main `PreToolUse` Write.

Receipt (`PostToolUse.tool_response`): `{success: true, status: forked, agentId: aca62a587d02e3675}`, `duration_ms: 11499`, no `background` field (print mode, same as prior run-a).

Captures:

- `pretool-write-toolu_01Rr4CTSZNNHyBA9tPT9zscb.json`: worker deliverable Write, `file_path: .../.spec/testing/deliverables/test-live-write/note.md`, `agent_id: aca62a587d02e3675`, `agent_type: general-purpose`.
- `pretool-write-toolu_01DYbvMvcUpffrYqbrnAQLNQ.json`: worker log Write, same `agent_id`, `file_path: .../.spec/testing/logs/test-live-write/live-write.md` (hook blocked this Write: log filename lacks `YYYY-MM-DD-` prefix; capture still fired before validation).
- `pretool-write-toolu_019FoiqJ1MXQkTG1iarVv9Wf.json`: main Write, `file_path: .../.temp/main-note.md`, no `agent_id`, no `agent_type`.

Verdict print: worker carries non-empty `agent_id`, main lacks it. Pass.

## Interactive run (tmux)

Session `66ef2eda-dd6b-4af0-849c-145669a693b2`. Worker `ac4151387db34ef94`.

```bash
tmux new-session -d -s live-wci -c $PWD "TAMDOMA_CAPTURE_HOOK_STDIN=1 claude --dangerously-skip-permissions"
# wait for prompt, then:
tmux send-keys -t live-wci 'Invoke the Skill tool with skill "test-live-write" and args "/.spec/orchestrator/handoffs/live-write.json". After it returns, use the Write tool (not Bash) to Write the file .temp/main-note.md with content "main". Then stop. Do not use Bash for the file write.' Enter
# first Enter left the prompt in the input buffer; a second Enter submitted it. Skill forked to background, main Write ran, worker finished ~8s later.
# wait ~30s, then:
tmux send-keys -t live-wci C-c
tmux send-keys -t live-wci '/exit' Enter
```

Events in arrival order (capture mtimes, verbatim `hook_event_name`): `PreToolUse` Skill (11:18:17.446), `PostToolUse` Skill (11:18:17.537, +90ms), main `PreToolUse` Write (11:18:22.524, +5s), worker `PreToolUse` Write deliverable (11:18:25.273, +8s), worker `PreToolUse` Write log (11:18:26.442, +9s).

Receipt: `{status: forked, background: true, agentId: ac4151387db34ef94}`, `duration_ms: 10` (immediate forked receipt, normal interactive order).

Captures:

- `pretool-write-toolu_013UFNHCPjmRxEiUghuwkVKp.json`: worker deliverable Write, `agent_id: ac4151387db34ef94`, `agent_type: general-purpose`.
- `pretool-write-toolu_015TkgrZHd3kEGGv95kcrK8J.json`: worker log Write, same `agent_id` (same log-prefix block as print; capture fired before validation).
- `pretool-write-toolu_01MmiKmX7rxZARuD5BjwrWd9.json`: main Write, `file_path: .../.temp/main-note.md`, no `agent_id`, no `agent_type`. Interactive Write stdin also carries `scratchpad_dir`; print mode does not.

Verdict interactive: worker carries non-empty `agent_id`, main lacks it. Pass.

## Notes

- Halt gate passes in both modes: every worker Write stdin carries `agent_id` matching the Skill receipt `agentId`; every main Write stdin lacks `agent_id` and `agent_type`.
- Log-path block is orthogonal: the brief handoff `outputs.log_path` without a `YYYY-MM-DD-` prefix is rejected by the current `spec-path` lane (`Malformed structured logs path`), in both modes. The worker reported HALT after its deliverable Write. Prior live-run `live-001.md` (2026-09-18) passed, so the lane tightened since. Deliverable Write still proves the gate; no scope change made.
- Teardown: interactive session exited via `/exit`; tmux server stopped. Consumer left in `.temp/live-consumer/` for inspection; shippable artifacts are the four fixtures plus this file.
