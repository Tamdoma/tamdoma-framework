This round settles who can reach the empty admin, how the agency signs in first, how client editors get accounts and with which role, and who proves editing works. Paths under the EmDash clone or `.claude/skills/dev-cf-workers-deploy/`, read 2026-09-29.

### 1 · How is the empty site locked until setup and import are done?

Until an admin exists, anyone can claim the site (setup/admin.ts:32-45). Setup state never transfers (transfer/format/settings.ts:36), and dev-bypass works only in dev, so a site can't ship pre-claimed (B,C). EmDash's own Cloudflare Access login mode would replace OAuth, invites and passkeys (guides/authentication.mdx:314-330), so it isn't used (B,C).

Research: better-than-training · sources above, guides/site-transfer.mdx:540-552 ("Keep the target unreachable until step 4 succeeds. EmDash does not hide a partially imported site from visitors.", B), Cloudflare Workers Access docs (developers.cloudflare.com/workers/configuration/cloudflare-access, via B), cf-rest.ts:7-22 (no Access calls yet), deploy-core.ts:356 (workers.dev closes at go-live by default, C) · both peers chose an outer Cloudflare Access gate. B's rebuttal showed it must stay until the import is verified.

- **1a (recommended, A,B; C on the gate type)** A temporary Cloudflare Access application on the whole Worker (`destination: {type: worker}`), allowing only the agency admin's email plus one service token.
  - It's created and read back before the EmDash deploy. The Worker target covers workers.dev, version preview URLs and any other hostname in one rule. A path rule on one hostname would miss preview URLs (B).
  - Proof: an anonymous request to a public page, `/_emdash/admin/setup` and `POST /_emdash/api/setup/admin` is redirected to Access.
  - The admin passes Access, signs in with GitHub or Google, and setup completes.
  - `site import` runs through the gate. The CLI sends the service token through `EMDASH_HEADERS` (cli/client-factory.ts:45-75), plus the admin's `EMDASH_TOKEN` (B).
  - Removal: once the import receipt is verified, the app, policy and service token are deleted. An anonymous `POST /_emdash/api/setup/admin` must then return `SETUP_COMPLETE`. Acceptance runs after.
- **1b (C)** Delete the gate as soon as setup completes, before import. There's no service token, but a half-imported site is visible, which the EmDash docs warn against (B).
- **1c** A guard in the kit's `worker.ts`. That puts custom auth code in the request path, and OAuth callbacks must carry its secret (B,C).

Pitfalls: the deploy token needs Access apps, policies and service-token write permission, which the skill hasn't needed before, so it's a preflight check. `cf-rest.ts` gains the create, read and delete calls. The EmDash docs say to keep the transfer token out of any agent (site-transfer.mdx:536). The import script reads it from env, and it never enters model context.

### 2 · Who owns the GitHub or Google OAuth app for the first admin?

Research: better-than-training · authentication.mdx:99,137-159 (`EMDASH_OAUTH_GITHUB_CLIENT_ID` and `_SECRET`, one callback per hostname), GitHub OAuth app docs (up to 10 callback URLs, B), and GitHub has no API to create or edit OAuth apps, so each is a manual step (C).

- **2a (recommended, A,C)** One GitHub OAuth app per site, in the agency's GitHub organization, used only by the agency admin. It's created at a checkpoint with two callbacks: workers.dev and the real domain. Secrets go in with `wrangler secret put` from env variables.
- **2b (B)** One OAuth app per site, owned by the client and administered by the agency, on the provider the client's editors already use, usually Google. Clients then sign in with that account everywhere, including on workers.dev before launch. This adds a per-site app registration on the client's side.
- **2c** One agency app for every site. GitHub's 10-callback cap limits it to about five sites at two callbacks each (B, C conceded).

### 3 · How do client editors get accounts, and with which role?

Research: authentication.mdx:211-249 (five roles, Editor manages all content, Admin also has settings and users, 7-day single-use invites), guides/email.mdx (without an email provider, invites are copied by hand and there's no magic link or recovery; `cloudflareEmail()` sends over a `send_email` binding with an onboarded sender domain), api/settings.ts:56 (settings need Admin, B), field report §5 ("Email is effectively a prerequisite").

- **3a (recommended, A,C)** Turn on `cloudflareEmail()` with an agency sender domain, onboarded once per agency. After go-live the agency admin invites each client editor, who registers two passkeys on the real domain. Email gives invites, magic links and recovery, as the field report advises.
- **3b (B, pairs with 2b)** No email provider. Invite links are copied by hand, and clients sign in with their Google or GitHub account through the site's OAuth app (authentication.mdx:245). If a passkey is lost, the linked account still works. Recovery then depends on the client keeping that account.

Role, same for both: client editors get **Editor**, and Admin stays with the agency (C). Editor can read but not change native settings: logo, site name, favicon, social and default SEO (rbac.ts:75-76, api/settings.ts:32,56, B). Giving a named client owner Admin instead also hands them users and plugins (B). Editors can create entries in any collection, including `site`, so templates read `site` by its fixed ID (C).

### 4 · Who proves editing works?

- **4a (recommended, A,B,C)** The agency proves it before go-live, on workers.dev:
  - Edit a block on a page, reorder or add a block, change an image and a menu item.
  - Save a draft and check visitors don't see it. Publish and check the warmed page refreshes. Revert.
  - Invite a throwaway Editor and confirm a settings change is refused, then delete it (B).
  After go-live the client accepts their invite on the real domain, registers two passkeys, edits one field and sees it live. Evidence records identity, role, entry, revision and the served page.
- **4b (B, pairs with 2b)** The real client accepts an invite on workers.dev before launch, signs in with Google or GitHub, and does the same edits. They register passkeys on the real domain after go-live. This catches client sign-in problems before launch. It needs 2b, because passkeys made on workers.dev stop working at go-live (authentication.mdx:23, C).

External operations (probed before handoff): Access app and policy create, read and delete (registry deploy token with Access write); `GET /_emdash/api/setup/status`; `wrangler secret put` for `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`, `EMDASH_ENCRYPTION_KEY`; Email Sending sender-domain onboarding and a test send (operator, once); `POST /_emdash/api/auth/invite`; Access service-token create and delete. `EMDASH_SITE_URL` and its go-live switch are owned by deploy-runtime 3a (C).

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check
- 1a vs 1b: C removed the gate after setup. The EmDash transfer guide requires the site to stay unreachable until the import receipt verifies, so A,B keep it through import.
- 2-4 form two packages. A,C: the agency signs in with GitHub, clients use invites, passkeys and email after launch, and the agency tests before launch (2a 3a 4a). B: clients sign in with their own Google or GitHub account and test on workers.dev before launch (2b 3b 4b). B catches client sign-in problems earlier. A,C need no client-side app setup.
- Whether Cloudflare Email Sending works on the agency's plan is a probe.
- Role: if the client must change the logo or site name themselves, Editor isn't enough. That needs Admin, or those move out of native settings.
- Rebuttals (`editor-access-rebuttal-{B,C}.md`) corrected: gate kept through import (B), B's app ownership and client acceptance attribution (B), OAuth as recovery without email (B), settings write test (B), GitHub's 10-callback cap (C conceded).
