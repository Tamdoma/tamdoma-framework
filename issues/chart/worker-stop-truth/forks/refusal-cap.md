# Refusal cap

## Question

Q1. The SubagentStop refusal (#848 missing declared log at a terminal stop, #858 handed-back stop held only by the worker's own running shell) must refuse once and then let a worker that cannot comply end as today. What caps it?

- 1a The host field `stop_hook_active`: refuse only when it is false. No new state.
- 1b A refusal recorded on the dispatch record, at most one per dispatch. New state field, written by the hook.
- 1c Both.

### Carries

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worker-stop-truth/INTAKE.md (#848, #858).
- Signposts (session, A's picks under Full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/worker-stop-truth/forks/signposts.md. 3a remove the free choice at the step the framework owns, no new model check layer; 4a deterministic local proof, red first; 6a cut over cleanly.
- Base design, decided 2026-11-23 and cut only for want of this probe: /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-stop-truth/forks/step-outcome.md `## Taken`, Q1.2 and Q4. Shape: refuse before `recordAgentStop` (pre-judge with `evaluateAgentStop`, write no stop event for a refused stop); refuse only a `terminal` stop with a bound dispatch whose declared log is absent, or a `suspended` stop whose conditions hold `shell-running` and whose entry holds a handback; one refusal names every unmet obligation; once per stop.
- Shared opening map, agreed (A, B, C): /home/ivan/Work/infra/tamdoma/framework/issues/chart/parked-needs/slots/map-merged.md. One refusal for both conditions. No run.md line (M4b). P6: the loop is capped.
- Operator, 2026-12-03, session-wide: "Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective."

## Charting proofs

- Stop-refusal probe, 2026-12-03, door t1xr. Command: `akrogon run-check --name stop-refusal-probe --holder <chart>/direct -- sh -c "cd <scratch> && timeout 600 claude -p 'Run the probe-fork skill with the Skill tool, then reply with what it returned.' --model claude-haiku-5-5 --max-budget-usd 0.50 --allowedTools Skill Bash Write Read --output-format json"`. Run ec6c3928, exit 0, cost $0.010. Scratch project: a `context: fork` skill (`allowed-tools: [Read, Write, Glob, Grep, Bash]`, the framework's worker tool list) that backgrounds `sleep 900` and replies DONE; a SubagentStop hook that logs stdin and, once per agent id, prints `{"decision":"block","reason":...}` asking for a log file and naming each running shell from `background_tasks`. Identity: operator's logged-in Claude Code account, standing grant 3b. Version: Claude Code 2.1.334, claude-haiku-5-5, permission mode `auto`. Budget n=1 session, $0.50; reason: the only way to observe a forked worker refused at SubagentStop.
  - Result: stop 1 had `stop_hook_active: false` and `background_tasks` listing shell `bawiqjjy1` running. The hook refused. The fork continued, wrote `log.md` (`result: DONE`), loaded `TaskStop` through ToolSearch, stopped `bawiqjjy1` ("Successfully stopped task"), and replied DONE. Stop 2 had `stop_hook_active: true` and an empty `background_tasks`; the hook allowed it. `pgrep` found no `sleep 900` after the run. Capture: direct/capture-stop-refusal-probe-ec6c3928-….
  - Cleanup: the shell was stopped by the fork; the scratch project is deleted at pass end.
  - Limits: one Haiku run in a scratch project, not the framework's hook chain or a real handoff. `background_tasks` is documented as parent-session scoped. The framework registers only a PostToolUse observer on TaskStop (settings.json matcher `TaskStop`, posttool-taskstop-skill.ts, which exits silently for a task bound to no dispatch) and no PreToolUse hook on it; recorded fixtures run in `auto` or `bypassPermissions`. It does not prove a Sonnet or Opus worker complies, or behaviour under `default` permission mode.
- Docs, 2026-12-03, https://code.claude.com/docs/en/hooks (claude-code-guide read): SubagentStop keeps the subagent running on `decision: "block"` with `reason` ("The subagent receives that text"); `stop_hook_active` "is `true` when Claude Code is already continuing as a result of a stop hook"; Stop hooks are overridden after eight blocks in a row (`CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`), not stated for SubagentStop.

- Post-handback stop refusal, 2026-12-03, same identity, version and grant. Scratch hook refuses once at SubagentStop only after the agent's transcript holds a `SubagentHandback` call. Budget each n=1 session, $0.50; reason: B and C asked whether a handed-back worker continues after a block.
  - Run 0699031c (handback-probe): the skill fork stopped once (`WAITING`) and the `-p` session ended; no handback reached. $0.009.
  - Run with probe2 (check log check-stop-refusal-handback-probe2-1796329726111-…): the fork's background child handed back, was refused, and its transcript ends at the handback result ("Report delivered to your caller"), with no "Stop hook feedback" entry. Its report went to the main session, not the fork.
  - Run probe3 (check-…-probe3-1796329787874-…): main's foreground `sleep 120` was blocked by the harness; the fork never resumed. No new observation.
  - Run probe4 (check-…-probe4-1796329836821-…): a background agent with `PROBE-WORKER` handed back at 20:30:27.371Z, the hook blocked at 20:30:27.537Z, the transcript ends at the handback result. The keeper agent's `sleep 60` was blocked by the harness and the session ended about 1 s later.
  - Result: no run shows a handed-back worker continuing after a SubagentStop block. Suggestive, not a clean negative (session lifetime about 1 s after the block). Paid launches of this operation stopped under lifecycle-rules `## Grant reuse and paid sessions` after probe3 repeated a known failure.
  - Cleanup: every `sleep 900` ended with its session (`pgrep` empty after each run); scratch projects deleted at pass end.
- Handback deny, 2026-12-03, run handback-deny-probe (check-handback-deny-probe-1796329887003-…), $0.011, same identity, version and grant; n=1, $0.50; reason: the only way to observe a worker denied at `SubagentHandback`. Scratch project with a PreToolUse hook on `SubagentHandback` printing `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":...}}` while `log.md` is absent or a `sleep` runs.
  - Result: payload carried `agent_id`, `agent_type`, `tool_name: SubagentHandback`, `tool_input.message`, `permission_mode: auto`. Handback denied at 20:31:11Z and again at 20:31:16Z (the worker re-called it unchanged once); then it wrote `log.md`, loaded TaskStop via ToolSearch, stopped `b9ov0d7qf` ("Successfully stopped task"), and the third handback passed (20:31:22Z) and was delivered. No `sleep` left.
  - Limits: one Haiku run, a background general-purpose agent, not a skill fork bound to a framework dispatch; the deny shows in the transcript as "PreToolUse:SubagentHandback hook error: <reason>". It does not prove compliance after a single deny.
- Binding key, free, 2026-12-03: of 171 recorded fork first prompts ("Base directory for this skill"), 161 hold a `## Handoff` block and each such block holds exactly one `log_path`; the 10 without are probe or proof skills with no handoff (p6, p10, p11, p12, test-context-probe, proof-motion-judge, proof-video-judge, proof-video-role). The handoff path itself is absent from some prompts and other handoffs are cited in 24 (B F1, C 1).
- Shell notice statuses, free, 2026-12-03: `<status>` values in this repo's Claude Code transcripts under ~/.claude/projects: completed 3870, failed 32, killed 9, stopped 5, running 7.
- Hook payload copies (paths and fields only, no transcripts): direct/payloads/probe1-subagentstop.jsonl, probe4-subagentstop-after-handback.jsonl, probe5-pretool-handback.jsonl.
- Recorded forks, free, 2026-12-03: of fixture transcripts under `.claude/hooks/tests/fixtures` starting "Base directory for this skill", 3 hold a `SubagentHandback` call; the others end with a plain reply.

## Findings

Blind notes slots/refusal-cap-A.md, -B.md, -C.md; merged slots/refusal-cap-merged.md; rebuttals -rebuttal-B.md, -rebuttal-C.md; final shape slots/refusal-cap-final-shape.md with checks -final-check-B.md, -final-check-C.md (2026-12-03). Research tier: better-than-training (probes on Claude Code 2.1.334, the hooks docs, HEAD code, recorded fixtures).

- A's 1a (host `stop_hook_active`) is refuted: p6 carries `true` on the stop after the host's own `[handback-send-enforce]` nudge, and `SubagentStart` resumes reset it (B E1, C).
- No run shows a handed-back worker continuing after a SubagentStop block; the host tool text says the handback "ends your run". A PreToolUse deny on `SubagentHandback` keeps the worker working (A probes).
- PreToolUse carries no `background_tasks`; `launched_shells` is append-only (B R1, C 1).
- A foreground or `claude -p` fork's dispatch has no `agent_id` until `PostToolUse:Skill` after the stop (pretool-agent.ts header; C 2).
- The only gate run complied after the second deny, not the first (B R2, C 3).
- A not-offered worker suspended on its own shell gets no stall notice today: both `queueShellStallNotice` calls require a handback (C final 3).

## Taken

A's pick under Full autopilot, 2026-12-03, after blind notes, merge, rebuttals and one final-shape check. Signposts that decided: 3a (remove the free choice at the step the framework owns: the worker's own exit act), 4a (local red-first proofs on recorded or synthetic input), 6a, and the operator's "No stacking code on top of code ... Think about problems from the systems perspective." Not operator words.

Q1 answered 1b, reshaped by the probes: one obligation rule, two exit points, one counter.
1. Obligations of a worker bound to a dispatch: the declared `outputs.log_path` absent or stale by completion's own rule (`resolveExistingSkillLogPath` plus `isStaleLog` against `opened_at`); and, at the handback gate only, each own background shell still open. One refusal names every unmet obligation.
2. Handback exit: a PreToolUse hook on `SubagentHandback` denies the call (`permissionDecision: deny` with the reason) while an obligation is unmet, naming the log path and each open shell with "stop it with TaskStop <id>". This is the #858 fix and the handed-back #848 case.
3. Plain-reply exit: SubagentStop blocks (`decision: block`, exit 0) a `terminal` stop of a worker that has not handed back, when its log obligation is unmet. A handed-back stop is never refused.
4. Binding: the dispatch bound to the agent id; else, when the worker's first prompt starts with the skill-fork header "Base directory for this skill", the one open, unbound, non-inline fork dispatch of the session whose declared log path equals the `log_path` inside the prompt's own `## Handoff` block. None or several: no refusal. A child `Agent` (prompt without the header) never binds.
5. Shell liveness at the gate: launches keyed on the launch result's task id (`launchResultTaskId`); a shell is closed by a `<task-notification>` for that id with status `completed`, `failed`, `killed` or `stopped`, or by any `TaskStop` result for that id. The task-notification parse is `effort-evidence.ts`'s reader, extended to that closed set, not a second parser.
6. Cap: at most two refusals per dispatch across both points, a counter on the dispatch record, test-and-set inside `mutateHookStateStrict`, refusing only on an unclaimed, uncompleted dispatch; a failed write refuses nothing; a retry record starts at zero. Source of the number: the only gate run complied after the second deny.
7. Not refused: a stop or handback with no binding; a dispatch whose context delivery already failed. Refused: a HALT reply without its log (the record keeps NO_LOG either way).
8. Hook hygiene: nothing on stdout before the JSON decision (warnings to stderr); a refused SubagentStop writes no ledger event and refreshes the lease; the 8 s timeout falls open to today's path.
9. Stated limit: a worker never offered a handback that ends with a plain reply while its own shell runs is `suspended`, not refused, and gets no stall notice (both notice calls require a handback). #858's report is the handed-back case, which item 2 fixes.

Rejected: 1a (skips the stop after the host nudge; not a per-dispatch cap); 1c (stacks); SubagentStop only (cannot act after a handback); PreToolUse only (most recorded forks end with a plain reply); matching any handoff path in the prompt (ambiguous in 24 forks, absent in others; B F1, C 1); `launched_shells` at the gate (append-only); a cap of one (fails the only observed gate run).
Standing dissent: none. C's earlier `run.md` line stays out (map M4b, conceded).


- Correction 2026-12-03 after the leaf review (A's pick, one batch; slots/leaves-review-B.md, -C.md):
  - Item 4 binding: the key is the single `"log_path":` value across every `## Handoff` heading of the first prompt; 36 to 45 recorded forks open with an empty `## Handoff` block before the real one (B L1, C 4). Several values, or none: no binding.
  - Item 5 shell liveness: `inspectWorkerTranscript` keeps closing a launch on `completed` only (its callers `absent-child-proof.ts` and `recheck-completion.ts`, and `phase-advance-replays.test.ts`'s failed and killed variants, rely on it). `effort-evidence.ts` gets one launch-and-notice reader that takes the closing statuses as a parameter; `inspectWorkerTranscript` passes `completed`, the gate passes `completed`, `failed`, `killed`, `stopped` and also closes on a `TaskStop` tool result for the id (B L2, C 2). TaskStop result shape, observed in the handback-deny probe: tool_result JSON `{"message":"Successfully stopped task: <id> (<command>)","task_id":"<id>","task_type":"local_bash","command":...}`.
  - Item 7 context delivery: the obligation check runs `checkContextDelivery` on the worker's first prompt itself; a fail or a throw drops only the log obligation, never the open-shell one (B L3, C 1).
  - Item 8 timing: the SubagentStop decision follows the handback-offer wait (the first `waitForForkComplete`) and precedes `recordAgentStop` and the post-stop wait (B L4, C 3).
  - Item 1 log obligation: the log is resolved exactly as completion resolves it, reply first: `last_assistant_message` at the stop, `tool_input.message` at the gate, then the declared path, then `isStaleLog` (B L5).
