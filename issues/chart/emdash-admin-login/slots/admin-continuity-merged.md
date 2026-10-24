# admin-continuity merged notes (A, B, C), 2026-10-21, main 042d4644d

## Q1 sign-in after go-live
- 1a pre-cutover email gate at `go-live-ready` (A,B,C): a dev-build-emdash verifier on the workers.dev host with the site `EMDASH_TOKEN` (project `.env`, `--token-env`/`--client-env` like `verify-go-live.ts`) and the agency admin email (registry `emdash.admin_email_env`, read like `launch-core.ts`): GET `/_emdash/api/settings/email` needs `available: true` and `selectedProviderId` `cloudflare-email` (C: both fields); POST same path `{ to }` with the `sendClientInvite` header set (`X-EmDash-Request: 1`) needs a success envelope; any failure halts with a coded error carrying method, URL, status and body, never credentials (A,B,C); no POST after a failed GET (B). The checkpoint asks the operator to confirm the test email arrived (B,C), states workers.dev passkeys stop at cutover and a domain passkey is registered after `go-live-checks` (A,B,C). Cost: one script plus fake-fetch tests, go-live-ready text, one real email per launch.
- 1a2 inside deploy-core: rejected (A,B,C): deploy-core holds no EmDash token (C), it is workers-go-live's ordering surface, and it runs inside the long deploy, not at a repair checkpoint.
- 1b keep workers.dev: rejected (A,B,C): rpId follows `siteUrl`, so reachability restores no login.
- 1c canonical site_url from bring-up: rejected (A,B,C): setup claim on workers.dev fails the WebAuthn rp.id suffix rule; pre-go-live canonicals point at a domain that does not serve (C).
- 1d allowedOrigins / related origins: rejected (A,B,C): `validateAllowedOrigins` refuses workers.dev; EmDash verifies one rpId.
- 1e docs only: rejected (A,B,C): detects nothing.

## Q2 automation passkey
- 2a leave it (A,B): no post-go-live consumer (`verify-first-boot.ts`, `acceptance-labels.playwright.ts` run before go-live-ready; `spine.ts` local; `verify-go-live.ts` and `run-upgrade.ts` use bearer or anonymous calls). Cost: none.
- 2b loud refusal on present, differing `rpId` before browser launch, with parent-domain suffix allowed (C): few lines plus a browser-free test; turns a generic `credential-get failed` into a named cause.
- 2c re-mint: rejected (A,B,C): needs a canonical session that does not exist at that moment, no consumer.

## Q3 (new, raised by B and C) sites with GitHub removed
- Facts: setup claim never links GitHub (B,C); `verify-go-live.ts` reads `oauthAccounts` and halts `GO_LIVE_OAUTH_UNLINKED` until the operator signs in with GitHub on the domain (B,C); the framework pattern always ships `authProviders: [github()]` (A); clinique-la-roya removed GitHub by a local commit.
- A proposes 3a: keep the lock; a site that removes GitHub locally diverges from the framework contract and is Off route. B: recommend accepting a canonical magic-link session plus domain passkey only with operator approval of a lock change; never silently delete `GO_LIVE_OAUTH_UNLINKED`. C: asks whether the OAuth check should follow configured providers.

## Evidence
- better-than-training, emdash 1.0.1 (read 2026-10-21): `settings/email` GET and POST `requirePerm(settings:manage)`; `EmailPipeline` rethrows deliver errors, so POST returns `EMAIL_TEST_ERROR` on the #353 failure (B,C); magic-link send returns success in its catch (A,B,C); bearer token resolves to its user and `admin` scope covers settings scopes (B,C; two `@emdash-cms/auth` links model-knowledge per C); `passkey-config` rpId from `siteUrl`, `allowed-origins` same host or subdomain (A,B,C); single provider auto-selected and persisted (C).
- better-than-training: `extension.yaml` ends with checkpoint `emdash-go-live-ready`; `go-live-ready.md` runs no verifier (A,B,C).
- practitioner: #354 lockout run (A,B,C). better-than-training: W3C related-origin explainer (B). Okta and Dfns passkey RP ID docs: changing rpId invalidates passkeys; re-enrol or migrate while the old domain stays up (A, https://help.okta.com/oie/en-us/content/topics/identity-engine/authenticators/passkeys-relying-party-id.htm, https://docs.dfns.co/guides/developers/passkey-domain-migration, read 2026-10-21).

## Pitfalls
- Access gate on workers.dev could intercept bearer calls (C): A notes the lock deletes the gate after the import receipt, before first-boot; the halt body names the cause either way.
- Gating on providers list only passes a site that cannot send (C): require `available` and selection.
- Test email is not the magic-link message and not inbox proof (B,C): operator receipt at the checkpoint closes delivery; post-switch link base is proven by `readBackEmdashSiteUrl` (C).
- `insert-or-skip` means a launch without the extension skips this gate (C): recorded, deploy-core hardening belongs to workers-go-live.
- Wrong path `/test` in package comments (B): the route is `/_emdash/api/settings/email`.

## Proof before handoff (A,B,C)
- Target clinique-la-roya canonical host (named sender live), identity its launch-admin `EMDASH_TOKEN` read in-process from the site project `.env` (never printed), GET then POST one test email to the registry agency admin; operator confirms receipt. Effect one email; nothing written; no cleanup. Needs an operator grant (send). Workers.dev variant not provable on a live site (B,C).

## Leaves
- Two leaves, no shared file, no blocked-by (A,B,C; B: sender lands first so the gate passes on new sites, not a code dependency). `issues/open` empty, no in-flight collision (B,C).

## Where slots differ
- Q2: A,B 2a vs C 2b.
- Q3: A 3a Off route; B and C want the question asked; B wants operator approval for any lock change.
