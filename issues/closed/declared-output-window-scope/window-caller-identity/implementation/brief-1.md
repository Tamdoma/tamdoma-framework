# Brief 1: PreToolUse Write capture wire + live agent_id capture

## 1. Goal

Wire env-gated stdin capture into the Write/Edit PreToolUse hook, then run a live capture on Claude Code 2.1.276 proving a forked skill worker's Write hook input carries `agent_id` and a main-session Write does not. Plan decisions D4 (capture wire) and D5 (live capture gate). This is the leaf's halt gate: if the worker Write stdin lacks `agent_id`, stop and report the captured shape instead of continuing.

## 2. Numbered acceptance criteria

1. `.claude/hooks/index.ts` calls `captureHookStdin('pretool-write', stdinResult.data.raw)` in the stdin branch, immediately after the `stdinResult.ok` check and before toolName routing, importing `captureHookStdin` from `./posttool/dispatch-costs`. With `TAMDOMA_CAPTURE_HOOK_STDIN=1`, a spawned Write hook invocation writes `.temp/hook-capture/pretool-write-<tool_use_id>.json` containing the verbatim stdin JSON.
2. A scratch consumer at `.temp/live-consumer/` (gitignored, not shipped) runs the worktree hooks via absolute `bun` commands in its `settings.json`, with `PreToolUse` matcher `Write|Edit` → `<worktree>/.claude/hooks/index.ts`, plus the Skill `PreToolUse`/`PostToolUse` matchers → `pretool-skill.ts`/`posttool-skill.ts` so a dispatch opens a declared-output window.
3. Four committed fixtures under `.claude/hooks/tests/fixtures/window-caller-identity/`: `worker-print.json`, `worker-interactive.json`, `main-print.json`, `main-interactive.json`. Worker fixtures are verbatim PreToolUse Write stdin from a forked skill worker and contain a non-empty `agent_id`; main fixtures are PreToolUse Write stdin from the orchestrating session and contain no `agent_id`. `tool_input.content` and any business content are stripped (replace with `"stripped"`); session/agent/tool ids and repo paths stay.
4. Capture evidence written to `implementation/live-run.md` under the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/declared-output-window-scope/window-caller-identity/implementation/` (the registered checkout's issues tree — never the worktree's `issues/` tree), recording consumer layout, commands run, event order, and the agent_id verdict per mode.

## 3. Read-first list

- `.claude/hooks/index.ts` — stdin branch around line 200
- `.claude/hooks/posttool/dispatch-costs.ts` — `captureHookStdin` :15 (env gate `TAMDOMA_CAPTURE_HOOK_STDIN`, writes `.temp/hook-capture/<event>-<id>.json`)
- `.claude/hooks/pretool/pretool-skill.ts` — capture wiring precedent :38
- `issues/closed/batch-slot-pool/subagent-stop-completion/implementation/live-run/live-run.md` — exact consumer layout and capture procedure to copy
- `.claude/hooks/tests/fixtures/subagent-stop-completion/run-a-subagentstop.json` — real `agent_id`/`agent_type` shape
- `.claude/hooks/tests/declared-output-window.test.ts` — `runWriteLane` :177 shows the stdin JSON shape the hook expects
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit `.claude/hooks/index.ts`: add `import { captureHookStdin } from './posttool/dispatch-costs';` and one call `captureHookStdin('pretool-write', stdinResult.data.raw);` after the `stdinResult.ok` guard. Nothing else changes in this file — the `caller` threading is brief-2's scope.
- Create `.claude/hooks/tests/fixtures/window-caller-identity/` with the four JSON fixtures.
- Create `.temp/live-consumer/` scratch consumer (gitignored): `.claude/settings.json`, `.claude/skills/test-live-write/SKILL.md`, `.spec/orchestrator/handoffs/live-write.json`, `.spec/config.md` copied from `.claude/workflow/.spec-template/config.md`, and the two schemas the previous consumer copied (`operator-invariant.schema.yaml`, `lens-connector-handoff.schema.json`).

Consumer pieces (copy the recorded layout):
- `settings.json`: `PreToolUse` matcher `Write|Edit` → `bun "<worktree>/.claude/hooks/index.ts"`; `PreToolUse` matcher `Skill` → `bun "<worktree>/.claude/hooks/pretool/pretool-skill.ts"`; `PostToolUse` matcher `Skill` → `bun "<worktree>/.claude/hooks/posttool/posttool-skill.ts"`. Timeout 8s each.
- `test-live-write/SKILL.md`: frontmatter `context: fork`, `agent: general-purpose`, `background: true`, `allowed-tools: [Read, Write]`, `output-type: log`; body instructs: read the handoff at the args path, Write one file inside `outputs.deliverable_dir`, then write `outputs.log_path` with frontmatter `skill: test-live-write`, `status: success`, body `DONE`.
- `live-write.json` handoff: `mode: direct`, `skill: test-live-write`, `inputs.scope: fixture`, `outputs.log_path: /.spec/testing/logs/test-live-write/live-write.md`, `outputs.deliverable_dir: /.spec/testing/deliverables/test-live-write/`, `user_confirmation.proceed: true`.

## 5. Do-not, reasons and exceptions

- Do not edit `hook-logger.ts`, `types/index.ts`, `validate-orchestrator-work.ts`, or any test file — that is brief-2's scope; the admission rule must not exist before the capture proves the field.
- Do not commit anything — B commits after the final unit.
- Do not write any file under the worktree's `issues/` tree — issue artifacts live only in the registered checkout's leaf folder (LESSONS.md 2026-09-13).
- Do not weaken the halt gate: if a worker Write capture lacks `agent_id`, do not patch around it — report the captured shape verbatim and stop.
- Do not add `agent_id` handling to `index.ts` beyond the capture call — parsing and admission are brief-2.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist so the capture stays evidence-first and the diff stays minimal; the only exception is a revised brief.

## 6. Ordered steps

1. Edit `.claude/hooks/index.ts` (criterion 1). Verify manually: `echo '{"tool_name":"Write","tool_input":{"file_path":"/tmp/x.md","content":"x"},"tool_use_id":"tu_test1"}' | TAMDOMA_CAPTURE_HOOK_STDIN=1 CLAUDE_PROJECT_DIR=<scratch> bun .claude/hooks/index.ts` then assert `.temp/hook-capture/pretool-write-tu_test1.json` exists and matches the input.
2. Build `.temp/live-consumer/` per section 4 (criterion 2).
3. Print-mode run (criterion 3): in `.temp/live-consumer`, `TAMDOMA_CAPTURE_HOOK_STDIN=1 claude -p 'Invoke the Skill tool with skill "test-live-write" and args "/.spec/orchestrator/handoffs/live-write.json". After it returns, Write the file .temp/main-note.md with content "main". Then stop.' --dangerously-skip-permissions`. Collect `pretool-write-*.json` captures: the worker's Write (inside the deliverable dir) and the main session's Write.
4. Interactive run (criterion 3): same consumer via tmux (`tmux new-session -d -s live-wci -c $PWD "TAMDOMA_CAPTURE_HOOK_STDIN=1 claude --dangerously-skip-permissions"`, send the same prompt, wait ~20s, `/exit`). Collect the second pair.
5. Inspect all four captures (criterion 3 + halt gate): each worker Write stdin must carry a non-empty `agent_id`; each main Write stdin must lack it. If any worker capture lacks `agent_id`, STOP: write the captured shape into `implementation/live-run.md` and return it as the report — do not proceed.
6. Copy the four captures into `.claude/hooks/tests/fixtures/window-caller-identity/` with the names in criterion 3, stripping `tool_input.content` to `"stripped"` and removing any business content.
7. Write `implementation/live-run.md` in the leaf folder (criterion 4) with consumer layout, commands, event order, and verdicts.
8. Run the section-7 command; paste results.

Advisory size: about 2 edited/created code paths plus fixtures, under 40 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/window-caller-identity && AKROGON_BASE=2eb1853642f01131b633efaa1c8d46a9b0d9360c bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when: the capture wire is in `index.ts` with a passing manual spawn check; four stripped fixtures are committed-ready under `fixtures/window-caller-identity/` showing worker `agent_id` present and main absent in both modes; `implementation/live-run.md` records the runs; the section-7 command output is pasted. If the halt gate fired, the report is the captured shape and the run stops there.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
