# Analytics apply forks: blind fork notes (B and C)

Write your own blind notes on the three open forks of the analytics-apply-declined chart, one section per fork. Follow the fork-notes definition in the "Blind peer exchange" section of `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (five parts per question). Do not read other slots' notes for these forks (anything under this `slots/` folder newer than the 2026-10-10 map files).

## Chart
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/CHART.md` (destination)
- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/INTAKE.md` (#179, #180, #181 and the operator note "Source: operator 2026-10-10")
- Your own 2026-10-10 opening map in this folder may be reused, but re-check every cited line at current main (38985e4ad); code has moved since.

## Forks (one section each)
1. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/forks/election-home.md`: Where does the operator's apply-or-decline election (and the existing GTM/GA4 public IDs) come from and live: a handoff input, a declared output, or a widened write gate?
2. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/forks/execute-inputs.md`: Does execute read its inputs from the deliverable directory, or is the route split so produced values are checked only once they exist?
3. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/forks/gate-arg-binding.md`: Are gate argument paths resolved when they are bound, and which placeholders does that cover?

## Carries and locks
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md` Taken (all five), especially 4a: check everything outside the route before any real change; values created inside the route are checked only once they exist.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/admission.md` Taken 1a-3a: thin admission on the receiving procedure's own declared inputs, no union of subroutine inputs across a route; delivered by the leaf `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/brief.md`, which merges only if its paired trials meet the bar. Say whether each fork depends on that leaf or must work without it.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/file-shapes.md` Taken: the writer's skill owns one loader per machine-read file.
- Settled scopes, not to reopen: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-setup/CHART.md` and `/home/ivan/Work/infra/tamdoma/framework/issues/closed/business-data-writes/ISSUE.md` (business write grant).

## Verbatim operator corrections
- 2026-10-10, this chart: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system."
- 2026-10-16, agent-latitude: "I just don't want to make this so deterministic that it always fails. We need some spacing for the agents to figure it out."
- 2026-10-16, storefront-build-quality: "What's the cost of this? Deterministic or probabilistic? Costs? Speed?" For every option, state whether it is deterministic or model-judged, its model cost where a recorded figure exists, and its time per run (measured, or labelled an estimate).

## What to settle
- Fork 1: who asks the operator and when (info-gathering, the orchestrator at the analytics apply phase, or the forked skill), where the election and IDs are recorded, and every reader of that record across skills and blueprints (name them by path and line). Say how a later change of mind (decline now, apply later) is recorded.
- Fork 2: which values the execute route's dispatch can know at dispatch time on both branches (apply-elected and declined), where the rest come from, and whether the route list matches what the skill body runs. Name the subroutine manifests and validator lines involved.
- Fork 3: which gate placeholders across all `verification-gates.json` files carry repo paths, how the binder can tell a path from a plain value, and whether any gate script already relies on receiving the raw form.

## Rules
Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file. Tier every evidence line (operator material, practitioner, primary documentation or code, model knowledge with the failed search).

## Return
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/forks-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/forks-C.md`
