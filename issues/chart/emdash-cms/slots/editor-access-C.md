Paths under the EmDash clone or `.claude/skills/dev-cf-workers-deploy/`, read 2026-09-29.

### 1 · How is the empty site gated until the agency admin finishes setup?

Research: better-than-training · setup/admin.ts:32-45 (only "users exist" or `setup_complete` block a caller), transfer/format/settings.ts:36 (setup state never transfers), dev-bypass.ts:2-19 (DEV only), guides/authentication.mdx:314-330 and deployment/cloudflare.mdx:233-252 (EmDash's `access()` adapter makes Access the only login, which would disable OAuth), deploy-core.ts:356 (`workers_dev_post_go_live: disable_after_config_sync` is the default, so the workers.dev hostname closes at go-live).

- **1a (recommended)** Cloudflare Access in front, without EmDash's adapter. Before the EmDash bring-up deploy, the extension creates one self-hosted Access application for `<worker>.<subdomain>.workers.dev` on path `/_emdash/*` with a policy allowing the agency emails by one-time PIN (`POST /accounts/{id}/access/apps`, then `/policies`, with `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`). Proof: an unauthenticated `GET /_emdash/admin/setup` returns a redirect to `cloudflareaccess.com`, checked before the Worker is deployed with EmDash. Removal: after the admin signs in, `GET /_emdash/api/setup/status` reports complete, the app is deleted, and an unauthenticated `POST /_emdash/api/setup/admin` returns `SETUP_COMPLETE` (admin.ts:42-45). Public pages stay open.
- **1b** A guard in the kit-owned `worker.ts` that requires a secret on `/_emdash/*` until setup completes. Custom code in the request path, one more secret, and OAuth callbacks must carry it.
- **1c** Deploy with setup already complete. Not possible: setup state does not transfer and dev-bypass is DEV only.

Pitfalls: the registry token needs the `Access: Apps and Policies` write permission, which the deploy skill has not needed until now, so the token check is a preflight. The gate covers `/_emdash/*` as the docs require (authentication.mdx:324), not just the admin path. cf-rest.ts (7-22) has no Access calls yet, so two client methods are added.

### 2 · Who owns the OAuth app, and how do client editors get accounts?

Research: better-than-training · authentication.mdx:99 (GitHub and Google can create the first user), :137-140,156-159 (`EMDASH_OAUTH_GITHUB_CLIENT_ID`/`_SECRET`, one callback URL per hostname), :211-223 (five roles, Editor manages all content, Admin has settings), :229-249 (invites emailed if a provider exists, otherwise copied; 7-day single use), guides/email.mdx:14,30,61 (`cloudflareEmail()` over a `send_email` binding, no key; other providers store keys in the database), field reports (Editor creates in any collection; magic link needs email).

- **2a (recommended)** One agency GitHub OAuth app for first-admin sign-in only. GitHub OAuth apps take several callback URLs, so each site adds two: the workers.dev callback before setup and the domain callback at go-live. Adding a callback is an operator checkpoint, since GitHub has no API for it. The secrets reach the Worker with `wrangler secret put` from `TAMDOMA_EMDASH_OAUTH_GITHUB_CLIENT_ID` and `_SECRET` in process env. Client editors never use GitHub: after go-live the agency admin invites them as **Editor** with `cloudflareEmail()` and an agency sender domain, and they register two passkeys on the domain. Email also gives recovery, which passkey-only sites lack.
- **2b** One OAuth app per client. Extra consent screens per site, nothing gained.
- **2c** No email provider, invite links copied by hand. Zero setup, but no recovery and no magic link, so a lost passkey means a database reset (authentication.mdx:313).

Pitfalls: Editor can create entries in every collection, including the single `site` settings entry, so templates read it by fixed id, not "first entry". Editors also see SEO fields on every collection with `hasSeo` on. Admin stays agency-only, because Admin owns users, settings and plugins.

### 3 · What does editor acceptance check, and who does it?

- **3a (recommended)** Agency on workers.dev before go-live, then client at handover. Agency: sign in with GitHub, edit one block text on one page entry, publish, fetch the page fresh and see the text, revert, then invite a throwaway Editor by copied link, confirm it cannot open Settings, and delete it. Client after go-live on the domain: accept the invite, register two passkeys, edit and publish one field, see it live.
- **3b** Client on workers.dev. Their passkeys bind to the workers.dev rpId (authentication.mdx:23) and die at go-live.
- **3c** Agency only. Nobody proves the client can sign in.

External operations: Access app and policy create, prove, delete (`TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`); `wrangler secret put` for the OAuth pair, `EMDASH_ENCRYPTION_KEY` and `EMDASH_SITE_URL`; Cloudflare Email Sending sender-domain onboarding plus the `send_email` binding (operator, once per agency); invite send from the admin; two REST page fetches.

Recommend 1a, 2a, 3a.
