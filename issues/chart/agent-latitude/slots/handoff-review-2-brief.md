# agent-latitude: leaf draft review, second pass (B and C)

A corrected the drafts in `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/agent-latitude-drafts/` from your returns (`/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/handoff-review-B.md` and `handoff-review-C.md`). Changed lines carry slot tags. A also added two Pending steps to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/CHART.md` (check reviews, and the checks before widening).

C: your D2 and D3 reviewed the closed shared-contracts leaves (the house style reference), not these drafts, so A set them aside. Your D1 is merged with B F3.

Held by A: B F4's "the new arm must accept the valid alternative plan". The operator's bar counts that probe's refusals as rounds and does not make acceptance a merge condition. B F11's Claude login as a readiness input: readiness inputs are only `env` or `file` held in a repo, and the recorded `claude -p` proof already shows the login works.

## Part 1: corrections

Read the corrected drafts. Write only where a correction does not resolve your finding, or introduces a new problem, with evidence (path:line) and the exact change.

## Part 2: one open question for the operator

B F1 found that the replay runner writes every handoff from code and runs network-plan, content-finalize and content-verify as direct scripts that skip the Skill hooks (`.claude/workflow/scripts/run-satellite-live-replay.ts` `scriptPhase`, `advanceOrdinary`, `runGatePhase`, `seedGateDispatchRecord`). The drafts now require every segment step to be a real Skill dispatch. One choice remains: who acts as the orchestrator in a trial.

- 1a: an orchestrator agent. The runner sets up the consumer and frozen inputs, then starts one `claude -p` orchestrator session that runs the segment from network-plan to content-verify as production does: it writes each handoff, dispatches each skill through the Skill tool, reads each result and fixes, sends to the repair owner, or stops. The trial then measures handoff refusals the orchestrator causes, its retries, and calls spent on logs. No existing runner does this; every live runner in `.claude/workflow/scripts/` drives skills from code.
- 1b: the scripted driver. The runner keeps writing each handoff from code and launches one `claude -p` session per step, each through the real Skill hooks. Cheaper and steadier, with precedent. Admission refusals of the driver's fixed handoffs are the same in every run, so the bar mostly measures loader, gate, completion and repair behavior, and thin admission is proven only by new-rules-pilot's hook tests.

A recommends 1a: the operator's stated pain is refused handoffs and calls spent reading logs, and only an orchestrator agent produces them. Answer with evidence:
1. Which option, and why?
2. Is 1a feasible headless with the framework as it is (an orchestrator session entering the blueprint at network-plan, Skill dispatch of fork skills, batch writers, the session lease, `total_cost_usd` covering fork children)? Name the code that would block it.
3. Under 1a, what must pilot-trials state that it does not state now?

## Rules

Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file.

## Return

- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/handoff-review-2-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/handoff-review-2-C.md`
