# Territory map B: workers-bindings-go-live

Read date: 2026-11-04. Independent map. No other seat's map read. No implementation or live Cloudflare mutation performed.

## Material forks

D1. Does #540 escape the Shopify lock? O1: defer its unsupported custom-Worker adoption to the future Shopify integration chart. O2: create a shared framework leaf now from a supported non-Shopify reproduction. Pick O1 on current evidence.
Reason: four non-Shopify blueprints invoke this deploy skill, but their supported Worker shapes already have dedicated rendering. None inspected reproduces arbitrary binding loss. EmDash is a bound Worker, but that alone does not establish this defect.
O1 cost/risk: the reported shop retains its manual workaround and incomplete phase evidence. O2 cost/risk: inventing generic Worker support under a shared-skill label would bypass the operator lock and enlarge the deploy contract without a demonstrated framework caller.
Reopen O2 only with a concrete supported caller, handoff/runtime, and before/after config showing a lost required field.

D2. Which config owns deployment? O3: keep existing static/upload and EmDash profile renderers. O4: preserve an externally owned Wrangler config and change only deployment-owned fields. O5: copy every possible Wrangler field into deploy.yaml. Pick O3 for current scope, reserve O4 for a separately authorized adoption requirement, reject O5.
O3 cost/risk: arbitrary application Workers remain unsupported, and profile renders intentionally replace custom additions. O4 cost/risk: JSONC, generated configs, environments, route ownership and asset paths must be handled at their actual reading boundary. An unqualified shallow merge can preserve stale bindings or overwrite another route owner. O5 duplicates Wrangler's schema and guarantees ongoing drift.
The intake's static-assets-only description is stale for current framework code: the static renderer now supplies media-worker.mjs, and the upload variant supplies its Worker, R2 and rate limits.

D3. Is a fresh local production bring_up required for smoke? O6: retain the current supported workflows. O7: accept verified existing Workers Builds deployment evidence for a future adoption flow. Pick O6 now. EmDash launch already records smoke after import and live probing, so it does not require rerunning bring_up merely to write the stamp.
O6 cost/risk: an independently deployed custom Worker still cannot enter the contract through an evidence-only adoption route. O7 cost/risk: a new evidence writer must prove the actual deployed commit/config and workers.dev policy, rather than trust an old timestamp or HTTP 200. Removing the gate would permit false completion.

D4. How should a future existing-Worker cutover persist? O8: commit owned route changes, deploy through established Workers Builds, verify the exact build commit and public result. O9: attach via API only. Prefer O8 if that future scope is authorized, subject to a real durability proof.
O8 cost/risk: a production push/build can replace live code, and push-triggered plus explicit builds can race. O9 cost/risk: attachment succeeds immediately but a later config-driven deploy may undo it. Existing api_preserved support is not proof that arbitrary configurations preserve domains.

## Caller inventory and current behavior

F1. local-business-website, national-brand-website, ecommerce-website and advertising-landing-page all declare prep, bring_up and go_live. Their emdash-cms extension converts the static site before baseline go_live. These are the complete direct blueprint callers found under .claude.
F2. Static Astro has a framework media Worker. Upload-enabled static sites add upload Worker entry, ASSETS routing, UPLOADS R2 and rate limits. These known fields survive the dedicated prep/go-live renderers. Arbitrary application bindings do not.
F3. EmDash prep writes deploy.yaml but skips Wrangler rendering. bring_up renders the EmDash profile. go_live uses attachEmdashGoLiveConfig, which retains the profile's entry, D1, KV, R2, images, email, vars and cron, commits config, pushes and verifies a Workers Build.
F4. EmDash runLaunch calls prep and bring_up, imports content, probes workers.dev, then calls persistConfigSyncSmoke. Its absence inside runEmdashBringUp is deliberate sequencing, not a missing writer. launch-sequence.test.ts asserts this persisted smoke.
F5. emdash-add-offer invokes deploy prep and bring_up in join mode. runJoinPrep does not regenerate Wrangler config. runJoinGoLive checks existing hub routes and records completion rather than attaching domains.
F6. Current ProjectDeployConfig is 4.0.0, not the intake's 3.0.0. runtime permits static or emdash, not a generic bound Worker. #352 is closed and its old CSP failure is not a current reproduction of #540.

## Practitioner questions and proof boundary

Q1. Which supported non-Shopify caller loses which required field today? A custom addition to a framework-owned profile is a different requirement from a renderer losing its own declared binding.
Q2. For adoption, who owns the source Wrangler file, generated dist config, environment and custom-domain routes? Do not infer ownership from the mere existence of main.
Q3. Can the exact live commit, production build, binding configuration and domain survival be read back after a second build? Current smoke compares durability/policy labels but is not that adoption proof.
Q4. Would changing repo root/schema/stamps repair a framework caller, or only Flexadur's legacy .spec wiring? The latter remains outside this chart's editable scope.
A1. No external operation is needed for the recommended deferral. No live proof or implementation handoff is claimed.
A2. If a supported defect reopens a fix, obtain the operator-approved bounded grant first: named account, disposable Worker/domain/repo, allowed bindings/builds, spend/time limits and cleanup. Existing credentials do not supply that grant.
A3. A config/Builds fix needs a real commit/push, POST /accounts/{id}/builds/triggers/{trigger}/builds, build/commit readback, domain/DNS/TLS/HTTP verification, binding/entry checks and a second build proving durability. An API-only option additionally needs PUT /accounts/{id}/workers/domains and the same subsequent-deploy proof. Record actual responses before handoff.
R1. go_live can delete conflicting DNS and install canonical redirects. A proof must include those operations only if its grant covers them, and account for cleanup without disturbing production.
R2. Replaying old Wrangler recordings or injected unit clients proves local control flow, not account permissions, binding preservation or domain persistence in Cloudflare.

## Evidence tiers

E1. Operator: issues/chart/headless-shopify-search/forks/delivery-owner.md, Answer, operator words dated 2026-10-03. No framework leaf for that Shopify work. Read 2026-11-04.
E2. Session signposts, not operator words: issues/chart/workers-bindings-go-live/forks/signposts.md, Taken. Framework code/instructions/schemas/fixtures only, no client .spec. Brief additionally requires bounded grants. Read 2026-11-04.
E3. Practitioner report, unverified: issues/chart/workers-bindings-go-live/INTAKE.md, Observation/Reproduction/Expected behavior. Flexadur's 2026-11-03 installed-copy report. Read 2026-11-04, no client repository inspected.
E4. Better-than-training, inspected code: .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts, runPrep, wranglerConfigFromProject, uploadWranglerFields, wranglerGoLiveConfigFromProject, runEmdashBringUp, attachEmdashGoLiveConfig, runGoLive, assertConfigSyncSmokeSettled, runJoinPrep, runJoinGoLive. Read 2026-11-04.
E5. Better-than-training, inspected contracts: same skill scripts/libraries/contracts.ts, ProjectDeployConfig. scripts/libraries/emdash-profile.ts, EmdashWranglerConfig/renderEmdashWranglerConfig. .claude/skills/_shared/libraries/cf-workers-deploy/index.ts, renderWorkersStaticAssetsConfig. Read 2026-11-04.
E6. Better-than-training, inspected workflow: .claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md and .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md, deployment declarations. .claude/extensions/{emdash-cms,emdash-add-offer}/extension.yaml and emdash-cms/extension.md. Read 2026-11-04.
E7. Better-than-training, inspected code/tests: .claude/skills/dev-build-emdash/scripts/launch-core.ts, runLaunch. Its test/launch-sequence.test.ts smoke assertions. Deploy skill test/deploy-core.test.ts, emdash prep/go-live cases, smoke gate and upload/media render assertions. Inspected, not executed. Read 2026-11-04.
E8. Better-than-training, recorded external answers: deploy skill data/recordings/wrangler-4.143.1/{standard,emdash}/README.md records 2026-10-16 captures. No new live durability proof. Read 2026-11-04.
E9. Practitioner report: [#352](https://github.com/Tamdoma/tamdoma-framework/issues/352), closed, historical remote-build CSP failure. Current runtime-specific CSP path differs. Read via gh 2026-11-04.
E10. Better-than-training, current vendor docs: [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) supports Wrangler/API attachment. [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) defines build/deploy configuration. [Attach Worker Domain API](https://developers.cloudflare.com/api/resources/workers/subresources/domains/methods/update/) documents PUT attachment. Docs establish available operations, not successful account proof. Read 2026-11-04.

## Fog

U1. No supported non-Shopify binding-loss reproduction was found. The original consumer's exact installed version, generated config and runtime classification remain unverified.
U2. No named bounded grant or disposable proof target is supplied. Live API/Builds durability and permission behavior remain unproved.
U3. Generic bound-Worker adoption may require decisions about bindings/migrations/secrets and config ownership, but no current authorized caller establishes that contract. Carry it to the future Shopify chart instead of creating speculative framework machinery.
