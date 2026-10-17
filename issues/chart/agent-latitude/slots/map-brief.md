# Opening map brief: how work passes between the orchestrator and skills (systems review), 2026-10-16

Task: write your own blind opening map for a new chart (working name "agent latitude") and its effect on the open shared-contracts chart. Work independently: you will not see A's or the other peer's map until all are done. Research it yourself; inspect the framework at /home/ivan/Work/infra/tamdoma/framework (main 1f2201dea) and outside sources where they matter (cite URL and date read).

Read-only: change no code, run no Cloudflare or deploy command, edit no file except your return file. Never open, print or grep `.env` or `.env.*` files; put `--include` filters or `--exclude='.env*'` on every grep. Do not read `.spec/orchestrator/`. Credential variable names only, never values.

Return path: slot B writes /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/systems-map/map-B.md, slot C writes /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/systems-map/map-C.md. Keep it compact (aim under 250 lines). Write in plain language.

## Intake: operator, 2026-10-16, verbatim
"ok, let's go. I just don't want to make this so deterministic that it always fails. We need some spacing for the agents to figure it out. In the past we had a lot of issues with all these tests that were just blocking progress all the time because they were constantly blocking everything simply because something was not properly done in a deterministic way. But this is October 2026. Claude models are much smarter now. So we need to make those. We need to make a better way or an easier way or a more simlistic way for the orchestrator to pass on what it needs to pass on and for the skills to accept what they need to accept. Everything according to the framework itself. Think about it from the system's perspective. Look at the stock and flow analysis, the reinforcing and the balancing loops, and find some breakthroughs that we can apply on a systemic level. Consult with slot B and C because this is very important. We can make it a new chart after this one. But I don't want to be bogged down in simple details and consistently change and swap all the time because some minor detail doesn't work. Maybe it's time to reamp that part of the system and make it better, faster, and maybe even cheaper based on the performance of the today's modern agents."

## Operator standing principles, verbatim (from the operator's global instructions)
## 1. Elegance first

Ask: before any decision or action, what removes the whole problem class, not just the particular case? The best option removes the fragile part instead of guarding it or stacking on top of it.

Anticipate: ask what this change could break or invite later, and prefer the option where that failure cannot exist, or failure is minimized.

Pick what a seasoned professional would defend: fewest moving parts, obvious in a year. Find the most elegant option even if it is the current one.
## 2. Function over form
Judge substance, never exact wording or format. 

Agents are probabilistic; the same output never comes out twice. Any check demanding exact words, formats, or ordering will eventually fail and block real work.

Quality judgment belongs to a thinking agent.

Mechanical checks validate function only: content exists, states are valid, nothing is blank or unfinished, costs are recorded. Strict format only where text runs literally as written: commands, numbers, fixed references. 

## Earlier operator corrections, verbatim
- 2026-10-10: "My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- 2026-10-15: "Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."

## Why the shared-contracts chart is affected
The open chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts has taken decisions that add blocking deterministic checks. Read its CHART.md and the Taken sections of forks/reads-declaration.md, forks/reads-coverage.md (including its Count), forks/step-checks.md, forks/stub-recordings.md and forks/capture-plan.md. Its next fork, forks/reads-scope.md, is held until this review. The chart exists because of real silent failures, for example #184: the satellite audit read a field the link-plan writer never writes, so its liveness check probed nothing on all ten sites and still passed (intake: issues/chart/satellite-deploy-truth/INTAKE.md).

## Live surfaces (start here, follow what matters)
- Orchestrator and handoff: .claude/workflow/orchestrator.md, .claude/workflow/scripts/ (contracts-verify.ts and others), .claude/hooks/infrastructure/ (handoff*.ts, gates.ts, phase-precondition.ts, verify-deliverables.ts, enforcement/), .claude/hooks/validation/, .claude/hooks/pretool/.
- Skill contracts: .claude/skills/*/SKILL.md frontmatter, skill.schema.yaml, subroutine frontmatter, .claude/skills/_shared/.
- Checks run on every change and at merge: akrogon.yaml `checks` (bun run framework:verify:cheap) and `merge_checks` (bun run framework:verify); package.json scripts.
- History: issues/log.jsonl (phase moves and failure reasons), issues/merge-attempts.jsonl, issues/closed/*/ (review and report files), learnings/LESSONS.md and learnings/history/, `akrogon flaky`.

## Questions
1. Systems map: the stocks (for example declarations, schemas, checks and guards, fixtures, open findings, blocked or failed leaves), the flows that fill and drain them, the reinforcing and balancing loops, and the delays, for how work and data pass between orchestrator, skills, subroutines, hooks and checks. Back each loop with repository evidence and numbers where you can count them.
2. Where does deterministic checking earn its place, and where does it block progress without catching real defects? Give the sorting rule you would use: strict machine check, judged by a thinking agent, or removed.
3. Breakthroughs: the few highest-leverage changes (name the leverage level, for example rules, information flows, goals, paradigm) that make passing and accepting work simpler, faster and cheaper with today's agents, without bringing back silent wrong-data failures like #184. For each: what it replaces, what it removes, its cost, and how we would know it works.
4. Effect on shared-contracts: for each Taken item named above, keep, lighten (say how) or reopen, with the reason. Same for the held reads-scope fork.
5. The new chart: a one-sentence destination, its material forks, and the pitfalls over its lifetime.

For each question give: your position with its reason and cost; the options you reject and why; the evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date; the pitfalls with what removes each; and any question you would ask that this brief does not. For outside material, practitioners first: name who has done this at scale and why they are worth hearing, where they agree and disagree, and what conditions flip their advice.
