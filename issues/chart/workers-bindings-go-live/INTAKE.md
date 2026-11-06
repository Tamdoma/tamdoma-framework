# Intake: workers-bindings-go-live

## Scope

#540 (dev-cf-workers-deploy prep and go_live render a static-assets-only wrangler.jsonc and drop main and bindings of a bound Worker; confirmed go-live needs a local production bring_up smoke).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#540
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#540

# dev-cf-workers-deploy go_live cannot take a Worker with bindings live: it rewrites wrangler.jsonc to static-assets only, so Flexadur Phase 13 was done by hand

Source: Tamdoma/tamdoma-framework#540
URL: https://github.com/Tamdoma/tamdoma-framework/issues/540

Origin repo: Tamdoma/flexadur

Unverified intake.

## Observation

During the Flexadur go-live on 03.11.2026 (blueprint `shopify-headless-commerce`, Phase 13), the `dev-cf-workers-deploy` go_live script was not run, because running it would have broken the live shop. Findings recorded in `.spec/meta/shopify-headless-commerce/deploy-go-live-report.md`:

- F8: `config_declared` go-live rewrites `wrangler.jsonc` to a static-assets-only config. That drops `main`, `vars`, `send_email`, R2, crons and the Durable Object, and the live shop needs all of them (Shopify webhooks, In Time shipments, price-list cron, withdrawal e-mail).
- F17: `.spec/workspaces/website/infrastructure/deploy.yaml` is schema 1.0.0. The script requires 3.0.0 with `repo_subdirectory` and an `artifact_authority` stamp, and only `prep` may write that stamp. `prep` rewrites `wrangler.jsonc` the same way (F8).
- F14: confirmed go-live requires `go_live.config_sync_smoke`, and only a fresh `bring_up` records it. That means a local `wrangler deploy` to production.
- F18: the meta blueprint's artifact root is `website/`, but the project lives at the repo root.
- F19: the root sentinel points at workspace `website` (`ecommerce-website`), while the phase is parked in `meta`.

## Location

`dev-cf-workers-deploy` go_live and prep (`.claude/skills/dev-cf-workers-deploy/scripts/run-go-live.ts`, `run-prep.ts`, `deploy-core.ts`), run from blueprint `shopify-headless-commerce` Phase 13 on a headless Shopify storefront deployed as a Cloudflare Worker with bindings.

## Reproduction

1. Take an Astro site deployed as a Worker whose `wrangler.jsonc` declares `main`, vars, `send_email`, R2 buckets, cron triggers and a Durable Object, built by Workers Builds.
2. Run the Phase 13 go-live (prep, then confirmed go_live).
3. prep and go_live render a new `wrangler.jsonc` from `deploy.yaml`, and it holds only name, compatibility_date, assets, routes and workers_dev.

Seen once (Flexadur). Not re-run, to avoid breaking production.

## Expected behavior

Go-live attaches the custom domains to the existing Worker, for example as `routes` entries with `custom_domain: true`, and keeps the existing `main`, bindings, vars and triggers. Go-live evidence gets recorded without a local production deploy.

## Urgency

Every headless Shopify project whose Worker has server routes or bindings is affected. Workaround used: `routes` for flexadur.eu and www.flexadur.eu were added by hand as custom domains with `workers_dev: true` (Flexadur commit `17425d94a`), then pushed, and Workers Builds deployed it and attached both domains. The blueprint phase state was not advanced, and no go-live evidence was written by the skill.

## Suspected cause

Supported hypothesis (agent): the deploy contract models only a static-assets Worker. In `deploy-core.ts`, `wranglerConfigFromProject` builds the config from `renderWorkersStaticAssetsConfig` with only `name`, `compatibility_date` and `assets`. `WranglerGoLiveConfig` is `WorkersStaticAssetsConfig`, which only adds `routes` and `workers_dev`. No field carries `main`, `vars`, `send_email`, `r2_buckets`, `triggers` or `durable_objects`, so any rendered config drops them. Contributing conditions: the 3.0.0 schema (`scripts/libraries/contracts.ts`) makes `prep` the only writer of `artifact_authority`, which forces the rewrite. Confirmed go-live also depends on a `bring_up` smoke that deploys locally to production.
Whose view: both (reporter findings F8/F14/F17-F19, agent read of the scripts).
Files read: `.spec/meta/shopify-headless-commerce/deploy-go-live-report.md`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (lines 74-82, 470-485), `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (schema versions). These are the vendored copies in the consumer repo and may differ from the framework source.
Not inspected: `run-go-live.ts` end to end, and whether a newer framework release already supports bound Workers. That would disprove this report.
Related reports: Tamdoma/tamdoma-framework#351 (config_sync_smoke never recorded, different cause: sitemap redirect). Tamdoma/tamdoma-framework#352 (go_live halt on an EmDash Workers Builds site, different halt). Tamdoma/tamdoma-framework#532 (same blueprint, missing launch steps, different defect). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-01 (limit 20) and "dev-cf-workers-deploy go-live" (limit 10).

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
