# Handoff review: worker-stop-truth (written and answered by A under Full autopilot, 2026-12-03)

Tree: issues/open/worker-stop-truth/ISSUE.md, issues/open/worker-stop-truth/stop-refusal/{brief.md, design.md, readiness.yaml, state.yaml}. Registered repo: framework (/home/ivan/Work/infra/tamdoma/framework). Sources on the leaf: Tamdoma/tamdoma-framework#848, #858. No blocked-by.

Scope: one obligation rule at the worker's two exits (PreToolUse deny on SubagentHandback; SubagentStop block on a plain-reply terminal stop), binding by agent id or the `## Handoff` log_path, at most two refusals per dispatch, today's path after.

Choices carried: signposts (A's picks, copy of parked-needs) and forks/refusal-cap.md Taken with its leaf-review correction. No seed-decision fork.

Grants: none. The leaf's proofs are local on recorded or synthetic input; no paid launch, no live change.

Seats: no `slots:` block (no model-sensitive work named).

Route: lifecycle. Direct not offered: the door runs under Full autopilot.

Usage (chart-usage.ts, outcome partial): chart worker-stop-truth - operator wait 24.5 min, operator turns 1; A=71023, B=30254, C=unmeasured output.

Live-run line: none. No done-criterion needs a live run.

Key parts per criterion:
- 1 rests on a SubagentStop block continuing a skill fork: proof stop-refusal-probe (run ec6c3928).
- 2 rests on a PreToolUse deny on SubagentHandback keeping the worker working, and on its payload carrying agent_id: proof handback-deny-probe; the TaskStop result shape and the notice statuses: free reads recorded in forks/refusal-cap.md.
- 3 rests on the `## Handoff` log_path in fork prompts: free count over recorded fixtures (forks/refusal-cap.md, corrected after the leaf review).
- 4 (a handed-back stop is never refused) rests on stop-refusal-handback-probe4, limits: suggestive only; the rule refuses nothing there, so a wrong reading costs nothing.
- Cut: nothing.

Closed at review: none.

A's answer: approve this tree and contract.
