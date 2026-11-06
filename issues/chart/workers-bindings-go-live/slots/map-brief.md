# Brief: opening map for chart workers-bindings-go-live (seat B or C)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-bindings-go-live/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-bindings-go-live/forks/signposts.md, section Taken. 1a order; 2a fix at the reading layer; 4a structured records decide; 5a framework code, instructions, schemas and framework fixtures only, never client .spec; live Cloudflare changes and paid launches only under an operator-approved bounded grant. Operator lock (operator words 2026-10-03, issues/chart/headless-shopify-search/forks/delivery-owner.md Answer): no framework leaf for headless Shopify blueprints; a future Shopify integration extension gets its own chart. Carried fork: issues/chart/shopify-launch-steps/forks/ (Owner fork) sent #532 (same blueprint) to that future chart. The first fork of this map is whether #540 falls under that lock: which non-Shopify framework blueprints or skills deploy a Worker with main or bindings through dev-cf-workers-deploy (for example EmDash, #352), with file evidence.

## Live surfaces (start here, go wider as needed)

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`wranglerConfigFromProject`, `renderWorkersStaticAssetsConfig`), `run-prep.ts`, `run-go-live.ts`, `scripts/libraries/contracts.ts` (deploy.yaml 3.0.0, `artifact_authority`, `go_live.config_sync_smoke`)
- every blueprint and skill that invokes dev-cf-workers-deploy, and the Worker shapes they produce (EmDash, Astro static, headless Shopify)
- existing proofs and fixtures for go_live and bring_up
- what a fix needs from Cloudflare (custom domain routes on an existing Worker; Workers Builds) and whether any proof call would need a live account and grant

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-bindings-go-live/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-bindings-go-live/slots/map-C.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
