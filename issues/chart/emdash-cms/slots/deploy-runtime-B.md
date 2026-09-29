This round settles the deployment profile, Lens review under server rendering, and promotion to the live domain. The locked static bringup and later EmDash conversion stay. `deploy/` means `.claude/skills/dev-cf-workers-deploy/`; `docs/` and `upstream/` mean the supplied EmDash clone's documentation and repository. All sources read 2026-09-29.

### 1 · Should the existing deployer support the EmDash runtime?

The current deployer reconstructs assets-only configuration. Allowing `main` alone would still lose bindings and scheduled work on later deployments.

Research: operator · intake simplicity constraint. Better-than-training · `deploy/scripts/deploy-core.ts:522-555,1660-1754`, `deploy/data/project-deploy.schema.json:18-46`, and `docs/deployment/cloudflare.mdx:18-105,220` · runtime support needs schema, config rendering and evidence changes together, including Astro's generated deployment config.

- **1a (recommended)** Add an explicit static/EmDash runtime profile to the existing deployer. The extension switches the already-established Worker after conversion, preserving Builds identities. Own `main`, DB, MEDIA, cron, runtime variables and secret-name references in typed config. Preserve Astro-generated assets, cache and image bindings. Keep targeted placement and disabled D1 sessions. Omit sandbox and KV. This keeps one deployment owner across bringup, review and go-live.
- **1b** Give EmDash a separate deploy path. Initial implementation may be shorter, but Builds, review, DNS recovery and evidence now have two owners.

Pitfalls: Update config/evidence schemas, types, manifest ownership and prep reruns together. Static build-closure checks need the verification fork's SSR replacement. Review-off must prove Lens absent while `main`, bindings and cron remain. The shared deployment blocks are at `.claude/workspaces/website/blueprints/{local-business-website:194-228,national-brand-website:191-219,ecommerce-website:188-216}.md` and `landing-pages/blueprints/advertising-landing-page.md:149-177`; only local-business currently adds `site-client-review` there.

Use one exact, tested Wrangler release locally and in Builds. Current pin is `deploy/data/wrangler-version.txt:1` (4.54.0), while `upstream/pnpm-workspace.yaml:174` specifies `^4.125.0`. Test 4.125.0 as the candidate, including static regression coverage, rather than treating the carried 4.99 minimum as sufficient. Record the dependency and lockfile, Node >=22.16 (`upstream/package.json:64`), and resolve the project-local binary instead of ambient PATH.

### 2 · Where should Lens inject its review scripts?

The current wrapper calls `env.ASSETS.fetch`, so it cannot render EmDash pages. Review must transform the response produced by Astro.

Research: better-than-training · `deploy/kit/lens-review-worker.mjs:29-60`, `deploy/subroutines/phases/review-deploy.md:30`, and `docs/deployment/cloudflare.mdx:79-89,172-177` · preserve exactly-once scripts and CSP reconciliation, but replace the static response source and account for the cache before the Worker.

- **2a (recommended)** Reuse the Lens response transformation in the EmDash fetch handler, preserving scheduled handling. Enable it only for eligible public HTML on the exact review host. Exclude admin, authentication, API and draft-preview responses. Disable caching for review responses and purge pre-existing public entries at review transitions. Go-live disables review, rebuilds, purges and proves script absence before DNS mutation.
- **2b** Add a separate review proxy Worker. It isolates injection but adds deployment, routing, cache and credential coordination.

Pitfalls: Cached HTML can bypass the injector entirely. Prove both transitions with warm caches and verify CSP. Content-only CMS edits do not produce `affected_files`; the content-authority and verification forks must define their review evidence instead of manufacturing a source commit.

### 3 · Should prelaunch review use the database that becomes production?

Promotion of one deployment avoids copying client edits at go-live. A separate staging deployment needs independent resources and an explicit content transfer policy.

Research: better-than-training · `docs/deployment/cloudflare.mdx:333-378`, `docs/reference/configuration.mdx:434-471`, and [Cloudflare environment documentation](https://developers.cloudflare.com/workers/vite-plugin/reference/cloudflare-environments/) · bindings are environment-specific and the build selects the environment, so a deploy-time flag alone cannot safely retarget generated config.

- **3a (recommended)** One permanent Worker, D1 and R2. Use workers.dev for prelaunch review, then attach the production domain without copying data. Set runtime `EMDASH_SITE_URL` to the prelaunch origin initially. During confirmed cutover, change it and Astro's canonical site setting to the production origin, preserve secrets and resource identities, then verify OAuth callbacks, admin, media and cache invalidation. Independent branch previews must be disabled or isolated before runtime deployment.
- **3b** Separate staging and production Workers, D1 and R2. Add environment-specific builds, secrets, admin setup and a frozen-edit export/import cutover. This costs more resources and coordination.

Pitfalls: 3a is promotion, not a safe post-launch testing environment. Failure recovery must restore origin configuration as well as DNS. Secret values stay in runtime bindings. Preserve `EMDASH_ENCRYPTION_KEY`; the preview HMAC already defaults to database storage (`docs/deployment/secrets.mdx:16,65`).

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check

No provider writes were run. Handoff needs real, cleaned-up probes with the selected identities. The command/API inventory is:

- Project-local Wrangler: `--version`, `deploy --dry-run`, `deploy`, `versions upload`, `secret put <NAME>` via protected input, and `tail`. Account deploy token plus account ID, with Workers/D1/R2 permissions. Named-resource provisioning occurs through deploy. Verify migrations, cron and media remotely.
- Existing REST calls (`deploy/scripts/libraries/cf-rest.ts:133-340`): under `/accounts/{account}`, `PUT /builds/repos/connections`, `GET /builds/tokens`, `GET /workers/scripts`, `POST /builds/triggers`, `PATCH /builds/triggers/{id}/environment_variables`, `POST /builds/triggers/{id}/builds`, `GET /builds/builds/{id}`, `POST /workers/domains`. Under `/zones/{zone}`, `GET /dns_records?name=…`, `DELETE /dns_records/{id}`, `POST /dns_records`, `PUT /rulesets/phases/http_request_dynamic_redirect/entrypoint`, `GET /ssl/certificate_packs?status=all`. Use the user-scoped Builds identity and configured account/zone permissions. Disabling the existing branch-preview trigger and cleaning up throwaway resources need separately specified, verified operations before handoff.
- Git push/remote-head reads: configured repository transport. Any repository provisioning uses `github-rest.ts:115-175` and its configured GitHub token.
- `emdash site export`, `site import --analyze/--confirm`: local source and destination agency-admin token (`EMDASH_URL`, `EMDASH_TOKEN`). HTTP/DNS/TLS probes use public access; authenticated edit/media probes use the admin identity. Exact inputs, versions, results and cleanup remain handoff prerequisites.
- Runtime `cache.purge({purgeEverything:true})` at review transitions: deployed Worker identity, no REST token (`docs/deployment/cloudflare.mdx:160-167`). Probe that a previously cached page changes after purge.
