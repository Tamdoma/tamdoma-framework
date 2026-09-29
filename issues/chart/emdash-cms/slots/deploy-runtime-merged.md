This round settles how an EmDash site gets deployed, reviewed by the client and moved to the real domain. Today's deploy skill only ships static files and rewrites the Worker config as static on every step (deploy-core.ts:521-555,1754), which the field reports confirm breaks a CMS. Paths are under `.claude/skills/dev-cf-workers-deploy/`, EmDash docs from the clone, read 2026-09-29.

### 1 · Should the existing deploy skill learn the EmDash runtime, or should EmDash get its own deploy path?

The skill's GitHub, Workers Builds, DNS, go-live and rollback code is the risky part and already proven. EmDash needs `main: src/worker.ts`, `nodejs_compat`, `DB` and `MEDIA` bindings, a cron trigger, placement and secrets (deployment/cloudflare.mdx:22-46,113-115, secrets.mdx:10,39). Wrangler creates the named D1 and R2 on first deploy (cloudflare.mdx:18).

Research: operator · simplicity constraint and field reports (`../emdash-big-picture-pitfalls.md` §3, §8) · better-than-training · deploy-core.ts:521-555,1531,1547,1660-1754, project-deploy.schema.json, cloudflare.mdx:18-46,105-115,220 · both peers ruled out a second path (A,B,C).

- **1a (recommended, A,B,C)** Add one `runtime` setting to the project deploy config: `static` (default, unchanged) or `emdash`. With `emdash`, the same skill writes the EmDash Worker config (entry file, bindings, cron, placement near the D1 primary, `EMDASH_SITE_URL`). It sets secrets with `wrangler secret put` from environment variables named in the deploy accounts registry, the same way `cf_api_token_env` is read (secret-env/index.ts:48, C), and keeps them through every later step. Its "review is off" proof checks the kit's entry file instead of "no `main`". One skill still owns bringup, review and go-live, but config rendering, schemas, types, prep ownership and evidence all change together (deploy-core.ts:547-555,1659-1675,1754, B). Every step inspects Astro's generated deploy config (`.wrangler/deploy/config.json`, cloudflare.mdx:210,220), because a correct `src/worker.ts` alone does not prove bindings and cron survived (B).
- **1b** A separate EmDash deploy skill. It duplicates the Builds, DNS and rollback code, which are the parts most likely to drift.

Pitfalls:
- Bringup runs a local `wrangler deploy` before Builds (deploy-core.ts:1531). With an entry file, Astro must build first, or the EmDash profile deploys through the Builds trigger only (C).
- Raise the one wrangler pin from 4.54.0 to an exact tested 4.125.x for every project, with a static-deploy regression run, and run the project-local binary instead of whatever `wrangler` is on PATH (wrangler-runner.ts:24-28, B,C). Builds needs Node 22.16+.
- Measure the compressed Worker size against the free-plan limit. The admin's about 30 locale catalogs pushed one field build past 3 MB.
- The free plan allows 5 cron triggers per account, and every EmDash Worker needs one, so a free account hosts at most five EmDash sites. The bringup preflight checks the account plan next to the D1 count (C).
- Workers Builds has separate production and preview build commands. Put branch logic in the repo `build` script, and audit static-era triggers and old Pages integrations at bringup (field report).
- The first request runs migrations, so the liveness check allows a slow first response (C).
- The D1 free cap is 10 per account.

### 2 · How does the client review (Lens) work when pages are rendered live?

The Lens wrapper injects its review scripts into files served by `env.ASSETS.fetch` (kit/lens-review-worker.mjs:29-60). Under EmDash, the pages come from the app's own `fetch`, and EmDash's Worker entry spreads that handler (packages/cloudflare/src/worker.ts:122-128), so wrapping it is small.

Research: better-than-training · lens-review-worker.mjs:29-60, subroutines/phases/review-deploy.md:30, cloudflare.mdx:79-89,160-177 · both peers put the wrap in the Worker entry (A,B,C).

- **2a (recommended, A,B,C)** The kit owns `src/worker.ts` for the EmDash profile in two variants, review on and review off. Review on wraps the app's `fetch` with the same HTML rewrite, only for public pages on the review address, never for admin, login, API or draft preview. The byte-equal check and widget probe stay. Review responses are not cached, and the page cache is purged when review turns on and off, so cached pages never skip or keep the widget (B). Go-live switches to review off, rebuilds, purges and proves the widget is gone before touching DNS.
- **2b** Lens as Astro middleware switched by a variable. The widget code moves into the client project and out of the kit's byte-equal check.

Pitfalls: a cached page can bypass the injector, so both switches are tested with a warm cache. Content edits in the dashboard change no files, so review evidence for CMS edits comes from the verification and content-authority forks, not a fake source commit (B).

### 3 · Does the client review on the same database that goes live?

Research: better-than-training · cloudflare.mdx:333-378 (Wrangler environments inherit no bindings), reference/configuration.mdx:434-505, api/site-url.ts:23-31 (a configured site URL overrides the stored one) · both peers chose one database (A,B,C).

- **3a (recommended, A,B,C)** One permanent Worker, one D1, one R2. The workers.dev address is the preview. Content is imported once, and the client's review edits are real content. At go-live, `EMDASH_SITE_URL` and Astro's `site` both change to the real domain in the config the skill already deploys (configuration.mdx:467-470, B), the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Go-live evidence records that the deployed `EMDASH_SITE_URL` equals the real domain, because without it the site falls back to the workers.dev URL stored at setup (api/site-url.ts:23-31, C). Passkeys are registered only after go-live (lock 4a). No second import runs.
- **3b** Separate preview and production Workers, D1 and R2. That means two imports, two setups, two sets of secrets, and a content freeze at cutover.

Pitfalls:
- The OAuth app's callback list must include both the workers.dev address and the domain, or the agency admin is locked out at cutover (C).
- Custom-domain attach must keep the Worker variables, or `EMDASH_SITE_URL` is dropped (C).
- Rollback must restore both site URLs as well as DNS (B).
- Branch preview deploys must be off or isolated, since they would hit the real database (B).
- After go-live, there's no separate test environment.

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check
- No disagreement between slots on the answers. B split Lens and database into separate questions, while C combined them. The merge follows B's split.
- Rebuttals (`deploy-runtime-rebuttal-{B,C}.md`) corrected: coordinated deployer changes and generated-config inspection (B), Astro `site` cutover (B), full probe list and project-local wrangler (B), env-var secrets (C), go-live site-URL evidence and passkey timing (C), cron cap of five sites per free account (C).
- 1a widens the deploy schema. 1b avoids that, but copies the go-live safety code, which conflicts more with the simplicity constraint.
- The field reports prefer a less coupled topology (static site plus git write-back) because a live site goes down with D1. Runtime-shape 1a already chose live pages with the page cache, and no 1.0.1 evidence reopens it.
- External commands the leaf names, each needing a real probe before handoff (B,C):
  - Project-local `wrangler --version`, `deploy --dry-run`, `deploy`, `versions upload`, `d1 info`, `secret put` and `tail`: `CLOUDFLARE_API_TOKEN` with Workers Scripts, D1 and R2 edit.
  - Existing Builds and domain REST calls (cf-rest.ts:133-340): the user-scoped Builds token for Builds calls, distinct from the deploy token, plus the zone token (deploy-core.ts:1563, B).
  - Git push and remote-head checks: the configured repository transport and GitHub token (github-rest.ts:115-175).
  - Local `emdash site export`, then `emdash site import --analyze` and `--confirm`: the claimed admin's token (`EMDASH_URL`, `EMDASH_TOKEN`).
  - Signed-in edit and media probes on the deployed admin: the admin identity.
  - Runtime cache purge: the deployed Worker itself.
  - Disabling old triggers and cleaning up throwaway resources: operations to specify and probe.
