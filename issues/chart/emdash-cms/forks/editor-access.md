# Editor access

## Question
Q1. Who owns the OAuth app for first-admin sign-in (per client or one agency app), and how are client editors invited: email plugin for magic links and invites, or copied invite links?
Q2. How is the open setup page guarded between deploy and admin claim?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Setup takeover: first visitor to setup becomes admin (S4 marks-zyz).
- Passkeys bind to the setup domain (guides/authentication.mdx:23,303). OAuth can create the first user (:97-99).
- Four fixed roles. Magic link needs an email plugin (B).
- Field reports (A,B): the 0.32 claim "setup is passkey-only and site_url poisons forever" does not hold on 1.0.1. OAuth can create the first admin (`guides/authentication.mdx:99`), and a configured `EMDASH_SITE_URL` overrides the stored write-once value (`api/site-url.ts:23-31`, `auth/passkey-config.ts:42-55`). Lock 4a stands, and a real probe confirms it before handoff.
- Email is needed for magic links, recovery and invites, not for OAuth setup. Every user should register two passkeys. CLI tokens last about 1 hour but refresh (`cli/commands/login.ts:273,347-352`, B F16).
- Editors can create entries in any collection. Quick create off is not access control (B F8).
- Merged round: `../slots/editor-access-merged.md`, peer rounds `../slots/editor-access-{B,C}.md`, rebuttals `../slots/editor-access-rebuttal-{B,C}.md`.

## Taken
Operator 2026-09-29, verbatim: "1a | 2a | 3a | q1 - no | 4a |"
- 1a: a temporary Cloudflare Access application on the whole Worker (`destination: {type: worker}`), allowing the agency admin's email plus one service token. It's created and read back before the EmDash deploy, and proven by anonymous redirects on a public page, `/_emdash/admin/setup` and `POST /_emdash/api/setup/admin`. The admin claims setup through it. `site import` sends the service token through `EMDASH_HEADERS` with the admin's `EMDASH_TOKEN`. After the import receipt verifies, the app, policy and service token are deleted, and an anonymous setup `POST` must return `SETUP_COMPLETE`. The deploy token needs Access apps, policies and service-token write, checked at preflight. `cf-rest.ts` gains the Access calls. The transfer token is read from env by the import script and never enters model context (site-transfer.mdx:536). Foreclosed: 1b gate removed after setup, 1c worker-entry guard.
- 2a: one GitHub OAuth app per site in the agency's GitHub organization, used only by the agency admin, with workers.dev and domain callbacks. It's created at an operator checkpoint because GitHub has no API for it. Secrets are set with `wrangler secret put` from env. Foreclosed: 2b client-owned app, 2c one shared app (10-callback cap).
- 3a: `cloudflareEmail()` with an agency sender domain, onboarded once per agency. After go-live, clients get email invites and register two passkeys on the domain. Email gives magic links and recovery. Whether Email Sending works on the agency plan is a probe. Foreclosed: 3b copied links.
- Q1 no: clients get Editor. Admin stays with the agency. Logo, site name, favicon, social and default SEO settings stay agency-managed. Templates read `site` by fixed ID.
- 4a: the agency runs acceptance on workers.dev before go-live: block edit, add or reorder, image and menu change, hidden draft, publish with warm-page refresh, revert, and a throwaway Editor refused a settings write. After go-live the client accepts the invite, registers two passkeys and publishes one edit. Evidence: identity, role, entry, revision, served page. Foreclosed: 4b client acceptance on workers.dev.

Operator 2026-09-29, verbatim: "n3 - we'll use sendemail.mdconsultingny.com for the first agency (there will be multiple, so we'll have to do it on a per project basis, keep that in mind. This should be put into the .env.example file as a template, in case that the client for that particular agency will need a CMS. Put it into the process in some of the phases or subphases as well)." and "you can also add those into the .env.example and follow the naming conventions and add comments for the new section."
- 3a revised: the sender domain is per agency, not one for the framework. The first agency uses `sendemail.mdconsultingny.com`. The domain comes from an env variable named per registry account (`<LABEL>_EMAIL_SENDER_DOMAIN`), templated in the framework `.env.example` with comments. When a blueprint accepts the EmDash extension, its preflight halts with instructions if the variable is empty or the domain isn't an accepted sender on the site's account. The launch sets `cloudflareEmail({ from })` from it, then activates the plugin under Extensions and selects it under Settings > Email (deployment/cloudflare.mdx, Email). Whether that activation has an API is a probe.

Operator 2026-09-29, verbatim: "n8 - yes"
- 1a refined: the agency admin email allowed through the Access gate is per agency, from the env variable `<LABEL>_EMDASH_ADMIN_EMAIL`.

Operator 2026-09-29, verbatim: "I'll use tamdoma account for testing. It's hello@tamdoma.ai | e4 - I'm gonna be using tamdoma.ai (my domain) for testing. So the email will be sendemail.tamdoma.ai"
- Probe identity: the Tamdoma Cloudflare account, admin email `hello@tamdoma.ai`, sender domain `sendemail.tamdoma.ai` (onboarded and verified by the operator). The first agency's production sender stays `sendemail.mdconsultingny.com`.

## Probes
- S2 Access gate. Identity: Tamdoma account through `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (user-owned token), wrangler 4.143.1 project-local, run by `scratchpad/probe-wr.ts` and `probe-cf.ts` which redact the account ID and token. Date 2026-09-29.
  - `POST /access/service_tokens` `{name, duration: "24h"}`: created. The secret was written to a scratchpad file and never printed.
  - `POST /access/apps` `{type: "self_hosted", destinations: [{type: "worker", worker_id}], policies: [allow email from `TAMDOMA_EMDASH_ADMIN_EMAIL`, non_identity service token]}`: created, destinations and both policies read back. The Worker must exist first, because the destination needs its script tag. In the real flow the static Worker already exists.
  - Anonymous `GET /`, `GET /_emdash/admin/setup` and `POST /_emdash/api/setup/admin` on workers.dev: all 302 to `tamdoma.cloudflareaccess.com` login.
  - Service token, with the `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers on `GET /` (operator ran `scratchpad/probe-svc-check.ts`, status only): 200 with the placeholder body. The non_identity policy lets the import token through the gate while signed-out requests get 302.
  - Limit: this proves the gate on a placeholder Worker only. It doesn't prove EmDash import through the gate, which is S3.
- S3 setup claim (2026-09-29, deployed version `3a59decf`, Tamdoma account). The operator opened `/_emdash/admin` in a browser, passed the Access gate with a one-time PIN to `TAMDOMA_EMDASH_ADMIN_EMAIL` (the first load spun while EmDash created its tables), chose **Empty site**, and clicked **GitHub** on the Sign In step with their private GitHub account. They landed in the dashboard. D1 read-back: one user, role 50 (Admin), `email_verified` 1, `oauth_accounts.provider` github, 0 passkeys. The admin footer shows "Built by MD Consulting v1.0…" from `admin.footerLabel`.
  - Finding: the admin's GitHub email doesn't need to match the Access allow email. The gate and EmDash are separate identities. The agency admin uses their own GitHub account, and the OAuth app can live in the agency's GitHub organization.
  - Limit: setup on the domain, invites and email aren't covered by this. They're S4 and the email probe.
- S3 gate removal (2026-09-29). After the import receipt verified: `DELETE /access/apps/{id}` 202, then `DELETE /access/service_tokens/{id}` 200. Listing both endpoints shows 0 matches for the probe name, and the local credential file was deleted. Anonymous `POST /_emdash/api/setup/admin` returns 400 `SETUP_COMPLETE`, and `GET /_emdash/admin` returns 302 to `/_emdash/admin/login`. The 1a sequence (gate, setup claim, gated import, gate removal, `SETUP_COMPLETE`) is proven end to end.
- S3 email and Editor invite (2026-09-29, operator in the admin UI, deployed version `3a59decf`, sender `cms@sendemail.tamdoma.ai` onboarded for the probe).
  - The operator activated Cloudflare Email under Plugins and chose it under Settings → Email. The test email arrived. D1: option `emdash:exclusive_hook:email:deliver` = `"cloudflare-email"`. This answers the 3a probe: Email Sending works on this plan with the `send_email` binding.
  - The operator invited a throwaway address as Editor. The invite email arrived, the link opened, and the Editor registered a passkey and signed in. D1: second user, role 40 (Editor), `email_verified` 1, 1 credential, 0 OAuth accounts.
  - The Editor's sidebar has no Admin section (no Settings, Users, Plugins, Content Types or Import). Server rule: `settings:manage` requires `Role.ADMIN` (`auth/src/rbac.ts:76`), checked by `requirePerm` on settings routes. Limit: no API write as the Editor was attempted, so the refusal is proven from code and the UI, not by a live 403.
  - API for activation: `POST /_emdash/api/admin/plugins/{id}/enable` and `PUT /_emdash/api/admin/hooks/exclusive/email:deliver {pluginId}` exist, both need `settings:manage` (`astro/routes/api/admin/hooks/exclusive/[hookName].ts:35`). Neither was called. The chart keeps activation as a one-time operator step in the launch checklist, so the leaf names no call.
