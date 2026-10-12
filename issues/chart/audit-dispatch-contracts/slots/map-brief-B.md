# Opening territory map brief, slot B

You are slot B, an independent consultant in a chart-issues door run by slot A. Work blind: do not read A's map. Read-only: do not edit repo files, do not run akrogon commands that write, do not close GitHub issues.

Repo: /home/ivan/Work/infra/tamdoma/framework (registered akrogon key `framework`).

## Intake
17 new GitHub reports, mirrored verbatim in /home/ivan/Work/infra/tamdoma/framework/issues/seeds/:
213 214 215 216 217 218 219 220 222 223 224 225 226 227 228 229 230 (files `issues/seeds/<n>-*.md`).
Not yet in any chart or leaf `sources`.

Existing open charts that may absorb some of them (read their CHART.md only as needed):
- issues/chart/satellite-deploy-truth (holds #184 #185 #193; #185 = `wrangler whoami --json` on pinned 4.54.0)
- issues/chart/satellite-current (holds #188 publish-cadence)
- issues/chart/script-lane-effort (#192), test-paths-with-spaces (#190)
- Also check closed/handed-off charts for overlap: issues/chart/{merge-gate,phase-outcomes,skill-fork-lifecycle,update-phase-gate,split-phase-gates,verify-gate,handoff-contract-gaps}.

Recent main commits (2026-10-11) may already deliver some reports, e.g. probe-waits commits for #220, scratch-root commits. Check `git log` against each report's failure.

Grounding: docs/reference-index.md, learnings/LESSONS.md, the AREA.md files it links.

## Task
Produce an independent territory map:
1. Per report: still reproduces on current main? (cite file:line), duplicate of another report or existing chart?, root cause guess with evidence.
2. Proposed grouping into chart destinations (one destination = one observable outcome), which reports join existing open charts, and which reports share a single root cause.
3. Material forks per destination: the decisions that change the outcome, options, what each option could break or invite later.
4. Practitioner questions and lifetime pitfalls.
5. Anything already delivered (name commit) or that should be closed as duplicate (name the other identity).

Cite path:line for every claim. Mark low-confidence items.

## Return
Write your map to exactly: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/chart-open/map-B.md
Write it only when finished (single write at the end).
