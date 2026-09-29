# Deploy runtime

## Question
Q1. How does dev-cf-workers-deploy ship a Worker with `main`, D1, R2, cron and secrets when prep rejects `main` and go-live proves `main_absent` (deploy-core.ts:1754)? Config-driven `worker.runtime` profile vs a separate EmDash deploy path.
Q2. How do Lens review (`kit/lens-review-worker.mjs:31` uses `env.ASSETS.fetch`), preview vs production D1, and the `EMDASH_SITE_URL` cutover work across review and go-live?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Wrangler pinned 4.54.0, EmDash needs >=4.99 and node >=22.16.
- D1 free cap 10 databases per account (C P25). `CLOUDFLARE_API_TOKEN` needs D1, R2 and Workers edit.
- Env: `EMDASH_SITE_URL`, `EMDASH_ENCRYPTION_KEY`, `EMDASH_PREVIEW_SECRET`, `EMDASH_URL`, `EMDASH_TOKEN`.
- Placement `mode:"targeted"`, `session:"disabled"` (C rebuttal R2).
- Field reports (A,B, `../slots/field-pitfalls-B.md`):
  - Free-plan Worker size limit: the admin bundles about 30 locale catalogs and pushed one build past 3 MB. Measure the compressed bundle against current limits before deploy (B F13).
  - Free plan allows 5 cron triggers per account. A second Worker can take production's slot.
  - Workers Builds has separate production and non-production build commands, and stale Pages integrations or static-era triggers can deploy the wrong pipeline. Branch logic goes in the repo `build` script, and old triggers are audited at bringup (B F22).
  - The static deployer overwrites `wrangler.jsonc` as assets-only and breaks the CMS (confirmed `deploy-core.ts:522-555,1754`).
  - Astro 7.3.3 and Tailwind 4 in `kit/pattern-package.json` avoid the reported Tailwind 3 crash. Prerender side effects under workerd are tested, not assumed (B F12).

- Merged round: `../slots/deploy-runtime-merged.md`, rebuttals `../slots/deploy-runtime-rebuttal-{B,C}.md`.

## Taken
Operator 2026-09-29, verbatim: "2a | 3a" and "1a (02)". Q1 was answered after the operator asked for the deploy skill's name (`dev-cf-workers-deploy`).
- 1a: `dev-cf-workers-deploy` gains `runtime: static|emdash` in the project deploy config. `static` is the default and is unchanged. `emdash` renders the Worker entry, bindings, cron, placement and `EMDASH_SITE_URL`, sets secrets from environment variables named in the accounts registry, replaces `main_absent` with an entry-file proof, and inspects `.wrangler/deploy/config.json` on every step. Pitfalls recorded in the merge also carry: exact wrangler 4.125.x run from the project, compressed size limit, five cron triggers per free account, Builds trigger audit, slow first response, 10 D1 per free account. The extension's deploy is a bringup rerun on the existing workers.dev Worker with `runtime: emdash`. It adds no new public deploy action (attach-point rebuttal B). Foreclosed: 1b separate EmDash deploy skill.
- 2a: moot under the revised attach point. Client review runs on the static site, so Lens never wraps EmDash pages. The extension turns the static review wrapper off before converting (attach-point B), and the kit's `src/worker.ts` has one variant.
- 3a: one permanent Worker, D1 and R2. Content is imported once, after client review. At go-live `EMDASH_SITE_URL` and Astro `site` change to the real domain, the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Evidence records the deployed `EMDASH_SITE_URL`. The OAuth callback list includes both addresses. Custom-domain attach keeps Worker variables. Rollback keeps D1 and R2 under an explicit recovery policy because a static rollback serves stale content (attach-point B). Branch previews are off or isolated. Foreclosed: 3b separate preview and production stacks.

## Probes
- P0, 2026-09-29, operator-run `bun scratchpad/probe-access.ts` from the framework root (Bun loads `.env`). Identity: Tamdoma account, `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`. Result: all six env names set. `GET /accounts/{id}/workers/scripts`, `/d1/database`, `/r2/buckets`, `/access/apps`, `/access/service_tokens` all 200. `GET /accounts/{id}/tokens/verify` 401 code 1000, which means the token is user-owned, not account-owned (the reads prove it's valid). GitHub `GET /user` 200. Cleanup: none, read-only. Limits: read access only. Write permissions, Workers Builds and Email Sending are not proven.
- S2 Cloudflare resources. Identity: Tamdoma account through `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (user-owned token), wrangler 4.143.1 project-local, run by `scratchpad/probe-wr.ts` and `probe-cf.ts` which redact the account ID and token. Date 2026-09-29.
  - `wrangler whoami`: works with the env token. The token lacks User Details Read, which is harmless.
  - `wrangler d1 create emdash-probe`: created. Wrangler asks to edit config and falls back to "no" non-interactively, so the deployer writes the database ID itself.
  - `wrangler r2 bucket create emdash-probe-media` and `emdash-probe-backup`: created.
  - `astro build` with `cacheCloudflare()`, `routeRules`, `images` and `send_email` bindings, cron and smart placement: `.wrangler/deploy/config.json` points at `dist/server/wrangler.json`, which holds all bindings plus `cache`. `migrations_dir` is added by the adapter.
  - Placeholder `wrangler deploy` standing in for the static site: Worker `emdash-probe` on workers.dev, script tag read with `GET /workers/scripts`.
  - Cleanup: pending, listed in the probe plan.
- S2 EmDash deploy, first try (same identity, wrangler 4.143.1, 2026-09-29).
  - `wrangler deploy` of the probe build uploaded 57 assets, then stopped at "The following bindings need to be provisioned: env.SESSION KV Namespace". The Astro Cloudflare adapter adds `kv_namespaces: [{binding: "SESSION"}]` with no ID (seen in `dist/server/wrangler.json`). The placeholder version stayed live, confirmed with `GET /workers/scripts/emdash-probe/deployments`.
  - EmDash needs this binding. Sign-in stores the user in the Astro session (`core/src/astro/integration/index.ts:281`, `core/src/astro/session-user.ts:63`).
  - `wrangler kv namespace create emdash-probe-session`: `Authentication error [code: 10000]`. The deploy token has no Workers KV Storage Edit.
  - Rule for L4: the deploy token needs Workers KV Storage Edit. The deployer creates the session namespace itself and writes its ID into `wrangler.jsonc`, and never relies on wrangler's interactive auto-provisioning.
- S2 EmDash deploy, second try (after the operator added Workers KV Storage Edit to the token, same identity and date).
  - `wrangler kv namespace create emdash-probe-session`: created. Wrangler's "add it on your behalf" prompt falls back to "no" non-interactively. The ID was written into `wrangler.jsonc` as `kv_namespaces: [{binding: "SESSION", id}]`, and after `astro build` the generated `dist/server/wrangler.json` carries it.
  - `wrangler deploy`: "Uploaded emdash-probe", "Deployed emdash-probe triggers", version `e4566850`. `GET /workers/scripts/emdash-probe/deployments` shows it replacing the placeholder version `769b5c53`.
  - The Access app on the Worker destination survived the deploy: anonymous `GET /`, `GET /_emdash/admin/setup` and `POST /_emdash/api/setup/admin` still return 302 to the Access login.
  - `wrangler secret put EMDASH_PROBE_SECRET` with a throwaway value from stdin: "Success! Uploaded secret", and `secret list` shows the name.
  - `wrangler d1 time-travel info emdash-probe`: prints the current bookmark and the restore command.
  - `wrangler d1 export emdash-probe --remote --output <file>`: downloaded, 32 bytes, no tables. EmDash creates its tables on the first request, and none had reached the Worker through the gate yet. Wrangler also prints a presigned R2 download URL valid for one hour, so backup scripts must not log wrangler's export output as-is.
  - Limit: an export holding EmDash data and a restore are not proven yet. That's S3, after the setup claim.
- S3 setup precondition (2026-09-29). With no site URL set, the setup wizard's first step refuses: "Set siteUrl or EMDASH_SITE_URL before running production setup" (`core/src/astro/routes/api/setup/index.ts:62`). EmDash reads the value at runtime from Worker vars (`core/src/api/public-url.ts:45`). Adding `vars: {EMDASH_SITE_URL: "https://<worker>.<subdomain>.workers.dev"}` to `wrangler.jsonc`, then `astro build` and `wrangler deploy` (version `3a59decf`), shows it as an Environment Variable binding. Rule for L4: the deploy profile sets `EMDASH_SITE_URL` to the workers.dev address before setup, and L8 switches it to the domain at go-live.
- First request after deploy: the browser spun until EmDash finished creating its tables (72 afterwards, 3 of them `ec_*` content tables), then the setup wizard loaded.
