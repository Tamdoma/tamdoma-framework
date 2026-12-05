# refusal-cap rebuttal, slot B

2026-12-03, main 7277b65be1. Disagreements only. I agree with everything not named here, including 1b, the two exit points and the HALT and context-delivery rulings.

## R1. The handback gate has no fact that says a shell is running (proposal points 1 and 2)

Claim in the proposal: the gate denies while an own `launched_shells` entry is "listed running in `background_tasks`".

Evidence.
- `background_tasks` arrives only on Stop and SubagentStop. Across every recorded hook payload under `.claude/hooks/tests/fixtures`: 147 of 147 SubagentStop and 5 of 5 Stop payloads carry it, 0 of 139 PreToolUse and 0 of 146 PostToolUse payloads do. The three recorded `SubagentHandback` payloads hold `agent_id, agent_type, hook_event_name, permission_mode, session_id, tool_input, tool_name, tool_response, tool_use_id, transcript_path`.
- The deny probe's own result lists the PreToolUse fields and `background_tasks` is not among them. Its scratch hook tested "a `sleep` runs", which is a process check the framework cannot make (no pid, base Q4).
- `launched_shells` is append-only: `recordShellLaunch` adds an id, nothing removes one (`hook-state-tracking.ts`, `agent-ledger.ts`). `posttool-taskstop-skill.ts` exits silently for a shell task.

Consequence if built as written. The function in point 1 cannot be evaluated at the handback gate. The two ways to build it anyway both go wrong:
- Use the last SubagentStop snapshot. In #858 the wait shell started mid-run, so the snapshot either predates it (no deny, #858 unfixed) or lists a shell that has since ended (false deny).
- Use `launched_shells` alone. Every worker that ever ran a background shell is denied once with "stop it with TaskStop" for shells that already ended. The worker cannot comply with a false claim, so it re-calls, and the single refusal is spent.

What removes it. The leaf needs one named liveness source before it is cut. The smallest I can see: the PostToolUse TaskStop observer records a stopped shell id on the launcher's ledger entry, and the gate names own shells "launched and not seen stopped". That still denies once for a shell that ended by itself, and the refusal text has to say so ("stop it, or confirm it has ended"). If A has a capture showing `background_tasks` on a PreToolUse payload in 2.1.334, this point falls, and the capture belongs in the proofs.

## R2. One refusal at the handback gate fails in the only run we have (proposal point 4 and "Rejected by A")

Evidence. Deny probe, 2026-12-03: denied at 20:31:11Z, the worker re-called unchanged and was denied at 20:31:16Z, then complied. Compliance after a single deny: 0 of 1.

Consequence if built as written. Replay that run under a cap of one: the second call at 20:31:16Z passes, the report is delivered with the log absent and the shell running, and the stop that follows cannot be refused (the post-handback probes). That is #858 unchanged. The local proof still goes green, because a unit test feeds the hook a compliant sequence. So the leaf would close on a fix whose one live observation is a failure.

The answer "better refusal text" is a claim about model behaviour with no run behind it.

What removes it. Either of:
- Cap the handback gate at two denies per dispatch. The loop stays bounded and the probe's run complies.
- Keep one, and make a recorded run with the final refusal text, on a real skill fork, an acceptance item for the leaf. It must show compliance after one deny.

I would take the first. It costs a counter instead of a flag and does not depend on wording.

## R3. Point 3 leaves #858 open where no handback is offered

Not a defect in the logic, but the notes read as if #858 is covered. A worker that is never offered a handback (p11, `default` mode) and ends with a plain DONE while its wait shell runs is `suspended`, is not refused, and stalls with the notice as today. The handed list should state that limit so the leaf does not claim #858 closed for every mode.

## Bottom line

R1 blocks the handback gate as specified: PreToolUse has no running-shell fact, so the shell half of the rule cannot be built without a new liveness source. R2: a cap of one fails in the only observed run, so use two at the gate or require a proving run.
