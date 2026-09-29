# Editor access B

Paths below are relative to the inspected EmDash checkout unless prefixed `F` (`.claude/skills/dev-cf-workers-deploy/`). Research only. No provider changes or invitations sent.

## Q1: Setup gate

**O1, recommended:** temporary Cloudflare Access protection for the entire existing Worker, established while it still serves static content. Require Zero Trust readiness. `POST /accounts/{account_id}/access/apps`: `type:self_hosted`, destination `{type:worker,worker_id:…}`, agency-admin-only Allow policy. This covers production and preview deployments across hostnames. Read back the application and audit competing bypass policies before deploying EmDash. [Worker Access documentation](https://developers.cloudflare.com/workers/configuration/cloudflare-access/).

Prove anonymous/wrong-user requests cannot reach setup pages, setup POSTs or OAuth callbacks on every reachable hostname. Prove the named agency admin completes OAuth, becomes Admin, `GET /_emdash/api/setup/status` returns `needsSetup:false`, and subsequent setup attempts fail. Keep protection through import and acceptance. Add client access only after setup completes.

For automation, create `POST /accounts/{account_id}/access/service_tokens` and a Service Auth policy through `/access/policies`, then attach it to the application. Pass `CF-Access-Client-Id` and `CF-Access-Client-Secret` through `EMDASH_HEADERS`, alongside `EMDASH_TOKEN` (`packages/core/src/cli/client-factory.ts:45–75`). [Service-token API](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/service_tokens/), [policy API](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/common-policies/).

After verified setup/import/acceptance, DELETE the recorded `/access/apps/{app_id}`, dedicated policy and service token. Verify public pages and closed setup again, including after domain attachment. [Removal API](https://developers.cloudflare.com/api/resources/zero_trust/subresources/access/subresources/applications/methods/delete/).

**O2:** temporary Worker-entry guard. Reject as default: adds authentication code and must cover assets, callbacks and every route. Precompleted setup contradicts lock 4a, and setup/users do not transfer.

**F1:** Do not configure EmDash's `auth: cloudflareAccess(...)`. That exclusive login mode disables OAuth, invites and passkeys. An outer temporary Access gate preserves them (`docs/src/content/docs/guides/authentication.mdx:320–322`). Worker-level Access currently rejects WebSockets, so probe any required admin realtime feature before acceptance. [Limitation](https://developers.cloudflare.com/workers/configuration/cloudflare-access/).

## Q2: Apps, invitations and roles

**O3, recommended:** one client-owned OAuth app per site, administered by the agency, using the provider the actual editors already have. Register exact workers.dev and production `/_emdash/api/auth/oauth/{provider}/callback` URLs. Keep self-signup domains closed. Admin creates explicit-role invitations with `POST /_emdash/api/auth/invite`; operator privately shares copied links. No email service required. Links expire after seven days and support OAuth acceptance with matching verified email (`docs/src/content/docs/guides/authentication.mdx:231–249`; `packages/core/src/astro/routes/api/auth/oauth/[provider]/callback.ts:231–239`).

**O4:** shared agency OAuth app. Less setup, shared credential/ownership exposure. GitHub now allows ten callbacks, so “every site's callback” is bounded. [Current GitHub docs](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app). Google accepts registered exact redirect URIs. [Google docs](https://developers.google.com/identity/protocols/oauth2/web-server).

**O5:** email delivery/magic links instead of manual sharing, only when requested. Adds provider credentials and sender-domain verification.

**F2:** Daily client accounts get **Editor (40)**. They can create/delete across collections, including `site`; quick-create hiding is not permission enforcement. Author cannot edit all imported entries. Native settings require **Admin (50)**, so a named client owner needs Admin to fulfill all-content control. Otherwise explicitly narrow that promise to agency-managed settings. There are five roles, not four (`packages/auth/src/types.ts:9–15`, `packages/auth/src/rbac.ts:19–29,51,75–76`; `packages/core/src/astro/routes/api/settings.ts:56`).

## Q3: Acceptance

**O6, recommended:** agency proves setup/import/security first; actual client signs in through their invite and performs acceptance using their assigned role. Edit homepage/hero/footer text, add/reorder/remove another block, update image/menu, save draft, verify anonymous isolation, publish, verify warm-page refresh, then restore approved content. Test native settings with the owner account and Editor denial. Record identity, role, entry/revision and served-page evidence. Repeat production login after cutover and register two passkeys there.

## External credentials

Registry-resolved `cf_account_id_env`/`cf_api_token_env` need Workers, Access Apps/Policies and Service Tokens permissions. OAuth registration/consent, secret upload and human login are checkpoints. Worker variables: `EMDASH_OAUTH_{GITHUB|GOOGLE}_CLIENT_ID`, matching `_CLIENT_SECRET`, `EMDASH_ENCRYPTION_KEY`, `EMDASH_SITE_URL`. Proposed temporary credentials: `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`; encode headers only in `EMDASH_HEADERS`. Use existing redaction/env handling (`F/scripts/libraries/env-resolver.ts:4–10`, `F/SKILL.md:238,251–252`); never record secret values. `cf-rest.ts` needs Access operations added.
