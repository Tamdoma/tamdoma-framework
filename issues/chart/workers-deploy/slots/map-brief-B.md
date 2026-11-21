# Map brief, slot B: workers-deploy

You are slot B, a consultant for the chart-issues door (slot A, hc t1xr) on repo /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, default branch main, HEAD 32dda55826). The session runs full autopilot: A answers every fork; you give your own independent view. Do not edit any file outside your return path. Do not edit any consumer repo. Make no Cloudflare, GitHub or other outside call that writes anything; read-only public documentation is fine.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in inspected files (path and function) on framework main. Look at the deploy and setup lanes as a system: what each action writes, which reader trusts it (completion hook, `parseLogFacts`, later actions reading `deploy.yaml` or trigger state), and where a run gets stuck or a stale state passes as success.

#794 carries a counting operator decision (lock, verbatim in forks/decision-794.md `## Taken`). Signpost 2a: it lands as decided; mechanics adapt to main's newer contracts; a mistake found is a finding with evidence, not a redesign. #787 carries no decision: its "Suggested fix" is the reporter's idea, an ordinary fork. Needs row N3 (Cloudflare credential name and account for read-only Workers Builds trigger reads, plus a grant for one reversible env-var write on a throwaway trigger) is pending. The Korvat consumer repo is not on this machine (row N8 pending).

Cover at least:
1. #794 lock against main: `deploy-core.ts` `writeDone`, `writeFailure`, every `writeDone` call site and the action catches that call `writeFailure` (`runPrep`, `runReviewDeploy`, `runBringUp`, `runEmdashBringUp`, `runGoLive`, `runJoinBringUp`, `runJoinGoLive`); `dev-cf-workers-setup/scripts/setup-core.ts` `writeDone` and its call sites; `.claude/hooks/infrastructure/log-facts.ts` `writeLogFacts`, `parseLogFacts`, `checkContext`, `logFactsContextForLogPath`; `dev-cf-pages-deploy/scripts/deploy-core.ts` (the pattern the lock cites). Does the lock hold on main as written? Do these handoffs carry `work.items` unit ids that `checkContext` would demand in `units`? What happens when `writeLogFacts` throws after a successful deploy (no `DeployHalt`, so no error file)? Which halts happen after `writeDone` (the lock names `runJoinGoLive`)? Does any non-`DeployHalt` error (the `ReadinessHalt` branch, plain `Error`) leave a stale DONE log? Is setup's FAILED log read correctly by completion (what does completion do with `result: FAILED`)? Who else reads these logs (hooks, tests, fixtures, recordings under .claude/hooks/tests/fixtures)?
2. #787 build variables: `cf-rest.ts` `setTriggerBuildVariables` (PATCH then GET of `/builds/triggers/<uuid>/environment_variables`) and `setTriggerBuildEnvironment`; `runBringUp` (trigger creation, set environment, preview trigger, first `triggerBuild`); `assertEmdashTriggerVars` (EmDash already writes SITE and BUN_VERSION with read-back); `run-prep.ts` and `runPrep` (where prep proves the build closure in a clean clone); `libraries/contracts.ts` and the deploy.yaml schema (`worker.*` fields); `dev-build-astro/scripts/lib/architecture/site-url-check.js` `SITE_ENV_FOREIGN_KEY`; the Astro `env.schema` pattern in dev-build-astro. What does the Cloudflare API document for this PATCH (merge or replace, `is_secret`, what GET returns for secret values)? Cite the doc URL and date read. Where should the variable NAMES come from (prep deriving them from env.schema, the builder writing them, the operator) and the VALUES (process env, the consumer repo's gitignored .env per standing design)? Does the preview trigger get SITE today? Is there a rerun path that would drop variables? Which design avoids depending on PATCH semantics at all? Which proofs would the leaf need (signpost hard limit: no live mutating call without a grant on a throwaway target), and which part could hand off without N3?
3. Whether #787 and #794 share a consumed output (a real dependency) or only files (not a dependency): one leaf per independently checkable outcome.
4. Overlap with handed or open work under /home/ivan/Work/infra/tamdoma/framework/issues/open/ (search for dev-cf-workers-deploy, deploy-core, log-facts, setup-core): any consumed-output dependency?
5. Recording families (signposts needs row N1 and its corrections): does any edit here change a model-facing input of a recorded family? A script-only change usually does not.
6. Proof: `bun run test:cf-workers-deploy`, `bun run test:cf-workers-setup`, `bun run hooks:verify`; synthetic fixtures; no paid or live run at charting. Consumer repos are evidence only (signpost 6a).

Per finding: the pick with reason and cost, rejected options with reason, evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date, pitfalls with what removes each, and any question the chart should ask that the list above misses.

## Inputs

- Intake (seed reports verbatim, operator door words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/INTAKE.md
- Lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/forks/decision-794.md
- Session signposts (A's picks, binding for this session): /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/forks/signposts.md, sections Taken and Needs
- Live surface, framework main: .claude/skills/dev-cf-workers-deploy/ (scripts/deploy-core.ts, scripts/run-*.ts, scripts/libraries/cf-rest.ts, contracts.ts, halt-codes.ts, env-resolver.ts, SKILL.md, test/deploy-core.test.ts); .claude/skills/dev-cf-workers-setup/ (scripts/setup-core.ts, test/); .claude/hooks/infrastructure/log-facts.ts; .claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts; .claude/skills/dev-build-astro/scripts/lib/architecture/site-url-check.js.
- Consumer evidence (read only): Buffalo Exterminators at "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" (its installed .claude copy and git log, deploy.yaml if present).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/map-B.md. Do not read any other map-*.md file in that folder. Then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/map-B.md"
