# Map C: workers-bindings-go-live (#540)

Read 2026-11-04. Seat C, independent.

## Summary

The defect is real but the Worker shape that triggers it is not one the framework ships. dev-cf-workers-deploy is the sole author of every `wrangler.jsonc` it deploys: it renders the file from `deploy.yaml` for its two runtimes (`static`, `emdash`) and never reads a project-authored one. A hand-authored Worker with `send_email`, vars, crons and a Durable Object exists only in the consumer's Shopify blueprint. That puts #540 under the 2026-10-03 lock.

## Forks

### F1. Does #540 fall under the Shopify lock?

Evidence for "which non-Shopify blueprints deploy a Worker with main or bindings through this skill":
- Four blueprints and one extension call the skill: `website/blueprints/ecommerce-website.md`, `national-brand-website.md`, `local-business-website.md`, `landing-pages/blueprints/advertising-landing-page.md` (phases deployment-prep, -bringup, -go-live), and `extensions/emdash-add-offer/extension.yaml` (join prep and bring-up). No workspace named `meta`, no blueprint named shopify-headless-commerce, `grep -i shopify` over `.claude` hits only analytics goal names and an Astro image test.
- Static runtime renders `main: media-worker.mjs`, the `ASSETS` binding, and with `worker.uploads` an R2 binding plus `ratelimits` (`deploy-core.ts` `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, `uploadWranglerFields`). The go-live render keeps them; test "go_live config-declared success persists durable go-live wrangler config after temp deploy" asserts `main` survives.
- EmDash runtime (#352's shape) renders D1, KV, R2, vars, crons, placement and `nodejs_compat` through `renderEmdashWranglerConfig` (`emdash-profile.ts`), in prep and again in `attachEmdashGoLiveConfig` with routes added. Nothing is dropped because the renderer owns every field.
- So every framework-shipped Worker already goes live with its bindings. The dropped fields in F8 (`send_email`, arbitrary vars, cron, Durable Object, project `main`) belong to a runtime no framework blueprint produces.

Options:
- 1a (pick). Under the lock. No framework leaf. #540 becomes the fourth input to the future Shopify extension chart, beside headless-shopify-search, checkout-event-owner and shopify-launch-steps. Close on GitHub as not planned with a pointer, after operator yes (same waiting shape as #532). Cost: Flexadur stays hand-launched with no skill evidence until that chart ships.
- 1b. Framework leaf: a generic third runtime (`custom`) whose prep renders no config, whose bring_up skips the local establish deploy, and whose go_live adds routes to the existing config. Rejected: adds a runtime with zero framework callers, and its only test case is a Shopify Worker, which the lock forbids designing here. It also duplicates what the extension chart must decide anyway (F2).
- 1c. Framework leaf narrowed to a non-Shopify defect inside #540. None found: F14 (smoke only from bring_up) is by design for framework shapes, where bring_up is the step that establishes the Worker; F17 is consumer drift (below); F18 and F19 are consumer blueprint state.

Reason for 1a: the lock's test is "framework leaf for headless Shopify blueprints"; #540's fix would ship a Worker shape only that blueprint uses. Precedent: shopify-launch-steps owner.md 1a (2026-11-03).

### F2. How should a bound Worker go live (input for the extension chart, decided there, not here)

- 2a. `api_preserved` for arbitrary Workers: go_live attaches each hostname with `PUT /accounts/{id}/workers/domains` against the existing script (`cf-rest.ts` `attachCustomDomain`, the third go_live branch), no config rewrite, no local deploy. Later risk: the domains live outside `wrangler.jsonc`; whether the next Workers Build `wrangler deploy` with no `routes` key leaves them attached is unproven (fog G1). Prep today hard-codes `durability_model: config_declared` (`projectConfigFromPrep`), so this path is unreachable without a prep change.
- 2b (my pick for that chart). Config_declared by read-merge: read the project's `wrangler.jsonc`, add `routes` with `custom_domain: true` and `workers_dev`, keep every other key, commit, push, poll the production build. This is the EmDash go-live shape (`attachEmdashGoLiveConfig`) and exactly the hand workaround proven live on flexadur.eu (commit 17425d94a per intake). Smoke: record `config_sync_smoke` from workers.dev liveness of the Builds-deployed Worker, no local production deploy. Later risk: JSONC comments (fog G2); the framework stops being the sole author of the file, so the review-off and media-kit byte checks must be skipped for this runtime as they are for emdash.
- 2c. Grow `deploy.yaml` to model vars, send_email, crons, Durable Objects. Rejected: every new binding kind reopens the schema, and the framework would be modelling a Shopify runtime.

### F3. Consumer schema drift (F17)

Flexadur's vendored skill and `deploy.yaml` are schema 1.0.0; the framework is at `ProjectDeployConfig` 4.0.0 (prep evidence 3.0.0). The reporter's open question "whether a newer framework release already supports bound Workers" is answered: no for arbitrary bindings, yes for `main` plus R2 on framework shapes. Drift lands through admin-factory-update, not this chart. No option, named so the extension chart does not rediscover it.

## Practitioner questions and pitfalls

- P1. Any future runtime must skip `assertMediaKitWorkingBytes`, `installReviewWrapper`, the finalizer pair and the `_headers` check the way `runtime: emdash` does; otherwise prep halts before rendering.
- P2. bring_up for a Worker already deployed by Workers Builds must not run `wrangler deploy` locally (`connectors/worker-establish`), or it overwrites production with whatever `wrangler.jsonc` holds. This is the exact break the reporter avoided.
- P3. `workers_dev_post_go_live` is hard-coded to `disable_after_config_sync` in prep; Flexadur kept `workers_dev: true` by hand. A read-merge path must take the policy from the existing file or the operator.
- P4. External operations a fix would call: `PUT workers/domains` (2a) or a Workers Build trigger plus poll (2b). Either needs a live account and a bounded grant under lock 5a before handoff; the existing tests stub both.
- P5. Local clone `~/Work/mutual/flexadur` is stale (last commit 2026-06-22, static-only `wrangler.jsonc`, no `.spec/meta` report). Consumer facts here come from the intake only.

## Evidence

- better-than-training · `deploy-core.ts` `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, `uploadWranglerFields`, `runGoLive` (three branches), `attachEmdashGoLiveConfig`, `projectConfigFromPrep`, `assertConfigSyncSmokeSettled`, `persistConfigSyncSmoke` call in bring_up after `worker-establish` deploy · 2026-11-04
- better-than-training · `libraries/contracts.ts` `ProjectDeployConfig` 4.0.0, `runtime?: "static" | "emdash"`, `PROJECT_DEPLOY_OWNED_REGIONS` (`go_live.config_sync_smoke` writer bring_up only) · 2026-11-04
- better-than-training · `libraries/emdash-profile.ts` `renderEmdashWranglerConfig`; `libraries/cf-rest.ts` `attachCustomDomain`; `_shared/libraries/cf-workers-deploy/index.ts` `renderWorkersStaticAssetsConfig` · 2026-11-04
- better-than-training · `SKILL.md` Invariants (static render retains `media-worker.mjs`; emdash prep renders no config); `test/deploy-core.test.ts` go_live config-declared, api-preserved and smoke tests · 2026-11-04
- better-than-training · four blueprint files and `extensions/emdash-add-offer/extension.yaml` as the only skill callers; `ls .claude/workspaces` has no `meta` · 2026-11-04
- operator · `issues/chart/headless-shopify-search/forks/delivery-owner.md` Answer (2026-10-03 verbatim) · read 2026-11-04
- practitioner · `issues/chart/shopify-launch-steps/forks/owner.md` 1a and its evidence rows (2026-11-03) · read 2026-11-04
- practitioner · intake #540 F8, F14, F17, F18, F19 and the hand workaround (reporter, consumer side, unverified) · 2026-11-04
- model-knowledge · Cloudflare custom-domains API attaches a hostname to an existing script without a redeploy; `wrangler deploy` applies `routes` with `custom_domain: true`.

## Fog

- G1. Whether a later `wrangler deploy` whose config has no `routes` key detaches API-attached custom domains. Decides 2a against 2b. Needs a proof call under grant.
- G2. Whether a read-merge of `wrangler.jsonc` can keep comments; Bun's JSON parser cannot, and the comment use in consumer files is unknown.
- G3. Whether the extension chart wants a per-runtime renderer like emdash (`runtime: shopify`) or a generic `custom` runtime. Both satisfy #540; the choice sets how many future consumer shapes the framework must model.
