# Analytics apply, fork "Greenfield IDs": blind fork notes (B and C)

Write your own blind notes on one fork. Follow the fork-notes definition in the "Blind peer exchange" section of `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (five parts per question). Do not read other slots' notes for this fork (`slots/greenfield-*.md` other than this brief).

## Fork
`/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/forks/greenfield-ids.md`: How does a new client with no GTM container or GA4 property get the public ID the site build needs, and should GTM be the only container type? Its Findings list what A found today; re-check each cited line at current main.

## Carries and locks
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/forks/election-home.md` Taken (2026-10-17): 1a the orchestrator asks apply or decline before each analytics apply run, authority for that run only, recorded in the run's branch artifact, the business file loses `analytics_apply.decision`. 2a info-gathering asks whether the client already uses GTM or GA4 and saves existing public IDs through its existing business writer before the build; preflight writes no business file. Do not reopen these.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md` Taken 4a: check everything outside the route before any real change; values created inside the route are checked only once they exist.
- Business writes open only in info-gathering and project-init (`.claude/hooks/pretool/business-write-gate.ts:244-262`); the settled business write grant (`issues/closed/business-data-writes/ISSUE.md`) is not reopened.
- Your earlier notes in this folder (`forks-B.md` / `forks-C.md` and rebuttals) may be reused.

## Verbatim operator corrections
- 2026-10-17, this fork: "But what if we don't have the GTM yet or GA 4? In fact, maybe we should always do the GTM. So that's okay, let's do 2a."
- 2026-10-10, this chart: fix from the systemic level, stock and flow, reinforcing and balancing loops.
- 2026-10-16, agent-latitude: "I just don't want to make this so deterministic that it always fails. We need some spacing for the agents to figure it out."
- 2026-10-16: for every option, state whether it is deterministic or model-judged, its model cost where a recorded figure exists, and its time per run (measured, or labelled an estimate).

## What to settle
- For a client with no GTM or GA4: when and by whom the GTM container (and any other ID the build reads) comes into existence so the build has it, where that ID is recorded so later builds and redeploys use it, and how this fits the per-run election (creating a container is a Google change). Weigh at least: the operator creates an empty container in the Google UI and gives its ID at info-gathering; the framework creates the empty container before the build; the build ships without analytics and a rebuild and redeploy follows apply. Say what each needs (OAuth timing, website URL, parent accounts) and what it could break later.
- With GTM only, whether the build still needs any GA4 ID, and whether GA4 property and stream creation can stay after launch (the stream takes the website URL, `resolve-target.md:170-172`).
- Whether `ga4-direct` should be removed or kept as an override: name every reader of `container.type` and `ga4.measurement_id` across skills, blueprints, gates and tests, and say whether removal belongs in this chart (destination in `CHART.md`) or is off route.
- Which blueprint preconditions and docs go stale under election home 1a and 2a and this fork (for example `workspaces/website/blueprints/ecommerce-website.md:1443`).

## Rules
Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file. Tier every evidence line (operator material, practitioner, primary documentation or code, model knowledge with the failed search). Run no live Google call.

## Return
- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/greenfield-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/greenfield-C.md`
