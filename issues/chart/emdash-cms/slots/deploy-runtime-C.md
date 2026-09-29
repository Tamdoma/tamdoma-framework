This round settles how the static-only deploy skill ships an EmDash Worker (entry file, D1, R2, cron, secrets) through bring-up, client review and go-live, with the fewest new parts. Paths under `.claude/skills/dev-cf-workers-deploy/`; EmDash docs are the clone, read 2026-09-29.

### 1 · How does dev-cf-workers-deploy ship a Worker with `main`, D1, R2, cron and secrets?

Prep renders `wrangler.jsonc` from `{name, compatibility_date, assets}` only (`scripts/deploy-core.ts:521-535`), the project schema allows no other worker keys (`data/project-deploy.schema.json`), review-off proves `main` absent (`:1660-1670, :1754`), and go-live re-renders the config (`:537-545`). EmDash needs `main: src/worker.ts`, `nodejs_compat`, `DB` and `MEDIA` bindings, a cron trigger and `placement` (docs `deployment/cloudflare.mdx:22-46, 113-115`). Wrangler creates the named D1 and R2 on first deploy (`:18`), and Workers Builds' `npx wrangler deploy` (`deploy-core.ts:1547`) already reads the adapter's merged config (`cloudflare.mdx:220`).

Research: better-than-training · `packages/emdash/package.json:122` (wrangler `>=4.99.0`, catalog `^4.125.0`), `deployment/nodejs.mdx:12` (Node 22.16+), `cloudflare.mdx:105-107` (first request runs migrations and applies the seed schema), `deployment/secrets.mdx:10,39` (`wrangler secret put`, never in `wrangler.jsonc`) · ruled out a second deploy path.

- **1a (recommended)** One `worker.runtime` field in the project schema, `static` (default) or `emdash`. Prep with `emdash` writes the EmDash `wrangler.jsonc` (entry, flags, bindings named after the Worker, cron, `vars.EMDASH_SITE_URL`, `placement`). One renderer takes the profile, so bring-up, review and go-live keep the same REST, DNS and rollback code. The review-off proof becomes profile-aware: static proves `main` absent, `emdash` proves `main` is the kit entry file. Secrets go through `wrangler secret put` from env-named values, same pattern as `cf_api_token_env`.
- **1b** A separate EmDash deploy skill. Duplicates Builds wiring, DNS cutover and rollback code, the parts most likely to drift.
- **1c** The extension phase runs `astro build && wrangler deploy` itself (template `package.json:13`). No evidence, no go-live proofs, no rollback.

Pitfalls: bring-up runs `wrangler deploy --config wrangler.jsonc` locally before Builds (`deploy-core.ts:1531`); with `main: src/worker.ts` the adapter must build first, so the `emdash` profile deploys through the Builds trigger only, or runs `astro build` before establish. The pin `data/wrangler-version.txt` is 4.54.0; raise the single pin to 4.125 for every project and re-probe static deploys. Builds needs Node 22.16+. The first liveness request applies migrations and seed schema, so the first probe is slow; the liveness budget must allow it. Bring-up requires one served sitemap root; EmDash's sitemap shape (`guides/seo.mdx:131`) is checked in the verification fork. D1 free cap is ten databases per account. `placement` needs the D1 primary location, read from `wrangler d1 info` after creation.

### 2 · Lens review, preview versus production D1, and the `EMDASH_SITE_URL` cutover

The Lens wrapper serves `env.ASSETS.fetch` and rewrites HTML (`kit/lens-review-worker.mjs:30-56`). Under EmDash the app is the Worker, so there is no assets binding to wrap. `siteUrl` is the one public origin and the passkey `rpId`; setup fails `SITE_URL_REQUIRED` without it, and `EMDASH_ALLOWED_ORIGINS` must be subdomains of `siteUrl`, which `workers.dev` never is (`reference/configuration.mdx:451-505`). Named Wrangler environments inherit no bindings and need their own D1, R2 and secrets (`cloudflare.mdx:335-378`).

Research: better-than-training · `packages/cloudflare/src/worker.ts:122-128` (the entry spreads the adapter's `{fetch}` handler, so wrapping `fetch` is one line), `cloudflare.mdx:172` (admin responses `private, no-store`) · Lens becomes a flag in the kit entry file; preview environment rejected.

- **2a (recommended)** The kit owns `src/worker.ts` for the `emdash` profile. Review-on copies a variant whose `fetch` wraps the app handler with the same HTMLRewriter code; review-off copies the plain variant. Byte-equal checks and the widget probe stay. One Worker, one D1, one R2: the `workers.dev` address is the preview, and go-live only attaches the domain, so imported content is production content and no second import runs. `EMDASH_SITE_URL` is the `workers.dev` URL at bring-up; go-live rewrites `vars` to the canonical host in the config it already deploys (`deploy-core.ts:1886`). Passkeys bound to `workers.dev` stop working, which lock 4a already accepts (OAuth first, passkey after go-live).
- **2b** Lens as Astro middleware toggled by a Worker var. Same redeploy per flip, but the widget code moves into the client project and out of the kit's byte-equal check.
- **2c** A `preview` Wrangler environment with its own D1 and R2. Two databases and two imports per site.

Pitfalls: Worker cache keys include the origin, so nothing cached under `workers.dev` leaks to the domain, but Astro `site` must already be the canonical host so OG and canonical URLs are right before cutover (static build does this today). The cron runs from bring-up before content exists; `wrangler tail` is the only proof it fires (`cloudflare.mdx:382`). The OAuth app callback URL must list both `workers.dev` and the domain, or the agency admin is locked out at cutover. Custom-domain attach must keep the Worker `vars`, or the `config_declared` re-render drops `EMDASH_SITE_URL` and setup breaks.

### 3 · External commands the leaf runs (probe each before handoff)

| Command | Identity |
|---|---|
| `wrangler --version` (pin probe) | none |
| `wrangler deploy --config wrangler.jsonc` (creates D1, R2 by name) | `CLOUDFLARE_API_TOKEN` with Workers Scripts, D1, R2 edit |
| `wrangler d1 info <name>` (primary location for `placement`) | same token, read |
| `wrangler secret put EMDASH_ENCRYPTION_KEY`, `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET` | same token; key from `emdash secrets generate`, local |
| Workers Builds trigger REST with `npx wrangler deploy` and Node 22 | user-scoped API token (existing) |
| `emdash site import <file> --url <workers.dev> --token` `--analyze` then `--plan --confirm` | admin-scope token from the claimed admin (`cli.mdx:582`) |
| `wrangler tail` (scheduled handler fires) | same token |
| Custom-domain attach and canonical redirect REST | existing zone token |

`emdash migrate` is not needed: `auto` mode migrates on first request.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check
- 1a widens the deploy schema. The alternative, 1b, copies the go-live safety code, which the simplicity constraint forbids more strongly.
- 2a puts a Worker entry file under kit ownership. It is the one file EmDash requires the project to own, and the review flag has to live somewhere.
- The single-database choice means the client reviews on the real database. The Lens widget only annotates, and review edits are real content edits, which is the point of the CMS.
