# Consultant prompt: phase-completion round 1

Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD e12399723. Read only. Write only your output file.

Chart: issues/chart/phase-completion/ (CHART.md, INTAKE.md with the verbatim #48 and #51 reports, forks/completion-correlation.md, forks/private-scratch.md). Background: issues/chart/satellite-network-simplify/slots/lane-merged.md L3 and lane-rebuttal-B.md D3; issues/chart/batch-and-bash-lane/forks/completion-authority.md (taken: file = coverage, worker log = outcome, gate = acceptance). Earlier findings cite 58f525efb; re-check citations at e12399723 (main now includes opus-effort-pins, effort-dispatch-guard, isolated-variant-workers and landing-variant-route).

Operator words, verbatim:
- "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

Answer on your own. Cite file:line at e12399723. Name an outside source (primary docs, for example Claude Code hooks or skills documentation, with URL and date read) where the question is about the harness, or record the failed search. Under 80 lines.

1. Q24 completion-correlation: how does a Skill completion get tied to the blueprint phase it was dispatched for today (posttool-core.ts, skill-completion.ts, runtime state, handoffs)? What is the simplest core design so a stale, duplicate or out-of-order completion cannot advance the wrong phase, and a per-item phase advances once after all its units are terminal? Does the merged effort-dispatch-guard or skill-completion code already carry a dispatch identity to correlate on?
2. Q25 private-scratch: what scratch directory does a forked Skill get from the harness (primary docs), do same-name and distinct-name forks share it, and should the framework inject a per-dispatch scratch path? Did isolated-variant-workers already solve part of this?
3. Replay proof: the smallest fixture set that proves stale stop, partial output, one-unit retry, repeated per-item dispatch and two concurrent sessions.
4. Any new material question.
