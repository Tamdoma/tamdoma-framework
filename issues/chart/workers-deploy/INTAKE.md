# Intake: workers-deploy

## Scope

Chart 10 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #787, #794: dev-cf-workers-deploy bring_up sets only SITE on the Workers Builds trigger before the first build (#787); Cloudflare deploy and setup scripts write a bare DONE dispatch log and setup logs a halt as DONE (#794). #794 carries a counting operator decision (forks/decision-794.md). Needs row N3 (Cloudflare, for #787) is pending in the signposts.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#787
- GitHub: Tamdoma/tamdoma-framework#794
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#787

# dev-cf-workers-deploy bring_up sets only SITE on the Workers Builds trigger and starts the first build in the same run, so a site whose build needs other build variables cannot be brought up

Source: Tamdoma/tamdoma-framework#787
URL: https://github.com/Tamdoma/tamdoma-framework/issues/787

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Blueprint `ecommerce-website`, step `deployment-bringup` (2026-11-20, Linux). The skill stopped before any Cloudflare call (hook then reported `NO_LOG`). Reason found by the worker: `bring_up` creates the production Builds trigger, calls `client.setTriggerBuildEnvironment(productionTriggerUuid, "https://<canonical_host>")`, and a few lines later calls `client.triggerBuild(...)` in the same run. `setTriggerBuildEnvironment` writes exactly `{ SITE: site }`. The site's `astro build` needs two more build variables (`PUBLIC_SHOPIFY_STORE_DOMAIN`, `PUBLIC_SHOPIFY_STOREFRONT_TOKEN`, declared in the Astro `env.schema` and read by a `prebuild` Storefront snapshot), so the first build would fail, and there is no point between trigger creation and first build where the operator can add variables in the dashboard. `prep` proved this build closure beforehand (clean clone, empty environment: the prebuild stops on the missing variable) but has no input to carry the finding into `bring_up`.

`.env.production` cannot carry the values either: `site-url-check.js:68` enforces `SITE_ENV_FOREIGN_KEY: .env.production may hold only the SITE key`.

## Location

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:3323` (set environment) and `:3348` (`triggerBuild`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:332-334` (`setTriggerBuildVariables(triggerUuid, { SITE: site })`)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/site-url-check.js:68`
- `deploy.yaml` / the prep and bring_up handoff inputs have no field for extra build variables.

## Reproduction

1. Build an Astro site whose build reads a build-time variable other than `SITE` (any headless Shopify site built on the blueprint: Storefront domain and public token).
2. Run `deployment-prep`, push, approve the checkpoint.
3. Run `deployment-bringup`. Every time: the first Workers Build has only `SITE`.

## Expected behavior

`bring_up` can set the build variables the site's build needs before the first build. Suggested fix: an optional list of build variable NAMES in `deploy.yaml` (written by `prep`, e.g. `worker.build_env: [PUBLIC_SHOPIFY_STORE_DOMAIN, PUBLIC_SHOPIFY_STOREFRONT_TOKEN]`), whose values `bring_up` reads from the process environment and merges with `SITE` in the one `setTriggerBuildVariables` call (production and preview triggers), halting `MISSING_ENV` with the name when one is absent, values redacted like tokens. `prep` could fill the list from the Astro `env.schema` keys it already sees while proving the build closure. A rerun of `bring_up` should also not drop variables it did not set.

## Urgency

Blocks `deployment-bringup` for every site whose build needs a variable besides `SITE`. Workaround used on Korvat (operator decision): the two public values go into a tracked file in the site repo that the build loads itself. That only works because both values are public; a site with a secret build variable has no workaround inside the framework. Not verified: whether a `bring_up` rerun overwrites variables an operator added to the trigger by hand.

## Suspected cause

Supported hypothesis: `setTriggerBuildEnvironment` was written for static sites whose only build-time input is the site URL, and bring-up has no step boundary between trigger creation and the first build.
Whose view: agent (worker read of the code, lead re-read of the cited lines).
Files read: the three files above in the consumer repo's installed framework copy (framework update of 2026-11-19), not the framework source repository.
Not inspected: `setTriggerBuildVariables` body (merge or replace semantics), the preview trigger path, the emdash runtime profile.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, own reports since 2026-11-18 limit 30, and "bring_up build variables" limit 8).

## Source: Tamdoma/tamdoma-framework#794

# dev-cf-workers-deploy and dev-cf-workers-setup scripts write a bare "DONE" dispatch log with no log-facts frontmatter, and setup logs a halt as DONE

Source: Tamdoma/tamdoma-framework#794
URL: https://github.com/Tamdoma/tamdoma-framework/issues/794

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-20)

Cloudflare deploy and setup scripts write their dispatch log through the shared log-facts writer, and a halt never leaves a DONE log. This is the operator's signed solution. Both consultants (AGY Neon and Claude Fable 5.2) reviewed it, and it was proven on Buffalo Exterminators.

### What ships

1. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
   - `writeDone` calls `writeLogFacts` from `.claude/hooks/infrastructure/log-facts.ts` with `{skill: "dev-cf-workers-deploy", outcome: "DONE", coverage: complete, units: [], inventory: [], local_plans: []}`. The body is unchanged (`DONE\nLog: <evidence path>`). This is the pattern `dev-cf-pages-deploy/scripts/deploy-core.ts:412` already uses.
   - `local_plans` stays `[]`. Every route of this skill carries entries, so nothing is locally planned. A wrong id would only throw in production, after the deploy succeeded.
   - `writeFailure` removes the log at `log_path` before it writes `workers-deploy-error.json`. This covers both cases where a halt could leave a DONE log:
     - `runJoinGoLive` calls `writeDone` and can still halt `CUSTOM_DOMAIN_HTTP_FAILED` after it. Every halt reaches `writeFailure` through the action's catch.
     - A failed rerun on the same log path would keep an earlier run's DONE log.
2. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: the bare `writeDone` is replaced by `writeSetupLog(logPath, outcome, lines)`, which also goes through `writeLogFacts`. A halt is logged `result: FAILED`. Before, a halt was logged as `DONE\nHALT: ...`.
3. Tests:
   - `deploy-core.test.ts`: the old `toStartWith("DONE")` check now parses the log facts. A failing rerun now leaves no log, only the error file.
   - `setup-core.test.ts`: the doctor log parses as DONE and the guarded go-live halt log parses as FAILED.

Not in scope:
- SKILL.md wording, the agent reply format (`DONE\nLog: <path>`), and the error file shape.
- Scripts that print `DONE\nLog:` to stdout (`teardown-core.ts:957`, `generate-persona.ts:478`). They write no log file.

Done when:
- Every successful deploy or setup action leaves a log that `parseLogFacts` resolves with the dispatch context, with no agent edit.
- A halted action leaves no DONE log at its `log_path`.

Verified here:
- `test:cf-workers-deploy` 623 pass, 0 fail.
- `test:cf-workers-setup` 28 pass, 0 fail.
- `hooks:verify` 5503 pass, 0 fail, parity 23 pass.
- A `tsc` run over both scripts shows the same 38 errors before and after the change, none in the changed files.
- Live: a `deployment-prep` dispatch on Buffalo Exterminators (handoff `a5a62a6c`), whose brief told the agent not to touch the log. The script wrote the frontmatter log itself, the completion hook passed, and `wrangler.jsonc` and `deploy.yaml` came out byte-identical.

## Observation

On Buffalo Exterminators (2026-11-20), both `deployment-prep` dispatches that ended DONE (handoffs `5a91ea4d` and `7e925125`) left only `DONE\nLog: <workers-prep.json path>` at `outputs.log_path`, with no frontmatter. Each time the forked skill agent noticed and rewrote the log by hand, which got the completion hook to pass. SKILL.md does not tell the agent to do this. Without the rewrite, completion reads a log in neither the facts format nor the old format, which is `log-facts unresolved`.

## Location

`dev-cf-workers-deploy` (all actions: prep, bring-up, review-deploy, go-live and the join variants, 8 `writeDone` call sites) and `dev-cf-workers-setup` (doctor, repair_registry, smoke_handoff, provision_handoff, guarded smoke). Blueprint phases include deployment-prep, deployment-bringup, deployment-go-live and site-client-review's review-deploy dispatch.

## Reproduction

Dispatch `dev-cf-workers-deploy` with `route: prep` and a valid handoff, and read `outputs.log_path` after `run-prep.ts` exits 0. Seen on 2 of 2 prep runs.

## Expected behavior

The script's log carries the log-facts frontmatter (`skill`, `result`, `coverage`), and a halted run leaves no DONE log.

## Urgency

Medium. Each deploy dispatch depends on the agent noticing and hand-writing the log. If it doesn't, completion blocks with an unresolved log. The worse case was in setup: a halted action logged `DONE` first. Workaround before the fix: the agent rewrites the log.

## Suspected cause

Supported (agent and both consultants).
- `deploy-core.ts:243-245` `writeDone` and `setup-core.ts:100-103` wrote the agent's reply text to the log file.
- The log-facts contract (`log-facts.ts`, `renderLogFactsContract`) came later and has one shared writer, `writeLogFacts`, which `dev-cf-pages-deploy` adopted and these two skills did not.
- `deploy-core.test.ts:2804` asserted `toStartWith("DONE")` and fixtures run with a null log-facts context, so the tests pinned the old format.

Files read: `deploy-core.ts` (`writeDone`, `writeFailure`, `runJoinGoLive`, `runGoLive`, `runPrep`), `setup-core.ts` (`runSetup`), `log-facts.ts` (`writeLogFacts`, `parseLogFacts`, `checkContext`, `logFactsContextForLogPath`), `dev-cf-pages-deploy/scripts/deploy-core.ts:405-415`, both test files, `dev-cf-workers-deploy/SKILL.md`.

Not inspected: other skills' scripts beyond a grep for `DONE\n` log writes, which found no other bare log-file writer.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, limit 8: "deploy-core writeDone log", "bare DONE log frontmatter", "dev-cf-workers-deploy log facts". #731 and #738 are other skills ending with no log at all, a different defect.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".
