# Intake: emdash-admin-login

## Scope

Destination: An EmDash site built from the framework pattern delivers CMS email, including magic-link login, and its admin can still sign in after go-live. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#353
- GitHub: Tamdoma/tamdoma-framework#354
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#353

# EmDash sites built from the dev-build-astro astro.config pattern cannot send CMS email (magic-link login fails) because cloudflareEmail from has no display name and Cloudflare send_email rejects it

Source: Tamdoma/tamdoma-framework#353
URL: https://github.com/Tamdoma/tamdoma-framework/issues/353

Origin repo: MDConsultingNY/see-beyond

Unverified intake.

## Observation

After go-live of an EmDash site, every CMS email failed, including magic-link login. Worker logs showed `[email:deliver] Provider "cloudflare-email" failed to send email to "<inbox>":` with an empty error message (stack through HookPipeline.executeWithTimeout, EmailPipeline.sendInner, sendMagicLink). The Cloudflare Email Sending activity log showed no entry for these sends. The sender domain was verified and healthy, and the fleet-watch Worker on the same account and sender domain delivered alerts fine.

A throwaway probe Worker with a `send_email` binding sent four payloads from the same sender to the same inbox:
- `from: { email }` with html: `TypeError: Incorrect type for the 'name' field on 'EmailAddress': the provided value is not of type 'string'.`
- `from: { email }` text only: same TypeError
- `from: { name, email }` with html: delivered
- `from: { name, email }` text only: delivered

## Location

`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:69` (`plugins: [cloudflareEmail({ from: '[EMAIL_FROM]' })]`), copied to the site `astro.config.mjs` per `kit/README.md:351` and `kit/quickref.md:60`. Runtime path: `@emdash-cms/cloudflare` `dist/plugins/cloudflare-email.mjs` `createCloudflareEmailDeliver`.

## Reproduction

1. Build an EmDash site from the pattern with `from` as a plain address string.
2. Deploy with a working `send_email` binding and a verified sender domain.
3. Request a magic-link login at `/_emdash/api/auth/magic-link/send`.
4. Send fails every time with an empty error message. Seen twice on 2026-10-21 (12:41:52Z, 12:53:58Z), Linux, framework release 2b0ad8e45, wrangler 4.143.1, compatibility_date 2026-05-21.

## Expected behavior

CMS email, including magic-link login, is delivered on a site built from the pattern.

## Urgency

High. After go-live disables workers.dev, a passkey registered there no longer works, so magic-link is the only admin login path, and it fails. Operators are locked out of the CMS. Workaround: pass `from: { email: 'cms@<sender domain>', name: '<Site name>' }` in the site `astro.config.mjs` and redeploy.

## Suspected cause

Supported hypothesis. The `@emdash-cms/cloudflare` plugin turns a string `from` into `{ email }` with no `name`. The `send_email` binding at this compatibility date treats `name` as required on `EmailAddress` and throws a TypeError. The pattern only offers a string placeholder, so every site built from it inherits the failure. Contributing: the EmDash log line drops the TypeError message, so the error looks blank and the activity log shows nothing, which hides the cause.

View: agent, confirmed by the probe Worker above.

Files read: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`, `kit/README.md:351`, `kit/quickref.md:60`, `website/node_modules/@emdash-cms/cloudflare/dist/plugins/cloudflare-email.mjs` (installed npm copy, not framework source), `.claude/skills/admin-emdash-fleet/kit/fleet-watch/watch.ts` (passes `{ name, email }`, which is why alerts work).

Not inspected: whether newer compatibility dates or newer `@emdash-cms/cloudflare` releases accept a nameless `from`, and why the EmDash email pipeline log drops the error message.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, "cloudflareEmail", "email sender name", "magic link", "send_email EmailAddress" (limit 10 each), and @me since 2026-10-19 (limit 20). #352 and #351 are other go-live defects from the same cutover.

## Source: Tamdoma/tamdoma-framework#354

# EmDash admin passkeys registered before go-live stop working after dev-cf-workers-deploy go_live, leaving magic-link email as the only admin login

Source: Tamdoma/tamdoma-framework#354
URL: https://github.com/Tamdoma/tamdoma-framework/issues/354

Origin repo: MDConsultingNY/see-beyond

Unverified intake.

## Observation

After a confirmed `go_live` of an EmDash site (`runtime: emdash`), the admin passkey created before cutover no longer works. Before go-live the admin is reached on the workers.dev host, so the passkey is registered there. Go-live changes the passkey relying party and turns off workers.dev, so that passkey cannot sign in anywhere. The only remaining admin login is the magic-link email. On this site that email was also broken (#353), so there was no admin access after cutover until #353 was fixed locally.

## Location

`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, EmDash go-live path (around line 3552): `siteUrl` is set to `https://${config.worker.canonical_host}` and `workersDev` is `false` when `workers_dev_post_go_live: disable_after_config_sync`. Also `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts`, which claims setup and saves `EMDASH_ADMIN_PASSKEY` against the pre-go-live base URL.

## Reproduction

1. Bring up an EmDash site, with `EMDASH_SITE_URL` on the workers.dev host before cutover.
2. Claim setup and register an admin passkey on workers.dev.
3. Run `go_live` with `confirm_cutover: true` and `workers_dev_post_go_live: disable_after_config_sync`.
4. Open `https://<canonical_host>/_emdash/admin` and try to sign in with the passkey. It is not offered or not accepted. Only magic link remains.

Seen once on go-live run go-live-1792584855411-1214548 (2026-10-21), Linux. The operator recovered by fixing #353, logging in by email, and registering a new passkey on the apex.

## Expected behavior

Not provided by the framework docs. The operator expected admin access to survive cutover, or to be told before cutover that every existing passkey will stop working and that working CMS email is the only way back in.

## Urgency

High at cutover time. If CMS email fails for any reason, the operator is locked out of the admin on a live site. The saved `EMDASH_ADMIN_PASSKEY` used by framework automation is also bound to the old host. Workaround: confirm a magic-link email arrives before cutover, then register a new passkey on the canonical host right after.

## Suspected cause

WebAuthn binds a passkey to its rpId. EmDash takes rpId from `siteUrl` (`node_modules/emdash` `src/auth/passkey-config.ts`, `getPasskeyConfig`) or from the request host when no siteUrl is set. Go-live rewrites `EMDASH_SITE_URL` from the pre-cutover host to the canonical host, so rpId changes. EmDash `allowedOrigins` cannot bridge this because extra origins must be the siteUrl host or a subdomain of it (`src/auth/allowed-origins.ts`, `validateAllowedOrigins`), and workers.dev is neither. Contributing: go-live disables workers.dev and does not check that a working admin login exists on the canonical host before or after the domain attach.

Contributing on this site: `EMDASH_SITE_URL` was pinned to the workers.dev host by a local commit before cutover (96ab1d871). If the framework expects `emdash.site_url` to be the canonical host from bring-up, then admin setup on workers.dev would fail origin checks instead. Either way the pre-cutover admin host differs from the post-cutover rpId.

View: agent, confirmed by operator experience.

Files read: `deploy-core.ts` (bring-up wrangler render ~2995, EmDash go-live ~3545-3600, `readBackEmdashSiteUrl` ~3517), `setup-claim.playwright.ts`, `SKILL.md` line 289, installed `emdash` dist sources for `passkey-config` and `allowed-origins` (installed package, not this repo's source).

Not inspected: whether `dev-build-emdash` launch docs tell the operator to register a canonical-host passkey after go-live. Would disprove: a go-live step or doc that already covers admin login continuity.

Related reports: Tamdoma/tamdoma-framework#353 (magic-link email broken, which removed the only fallback login). Searched Tamdoma/tamdoma-framework, all states, limit 8 each: "passkey", "rpId", "workers.dev go-live login", "EMDASH_SITE_URL", plus @me since 2026-10-19 (limit 20). #232 is related to EmDash launch but a different defect.

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
