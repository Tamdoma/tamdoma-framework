# Brief: emdash-launch

## What
Add the `emdash-cms` extension and offer it in all four blueprints: after `site-client-review` in `local-business-website.md`, and after `analytics-apply-execute` in `ecommerce-website.md`, `national-brand-website.md` and `advertising-landing-page.md`. When accepted, the extension runs before `deployment-go-live` in this order:
1. Launch preflight (checkpoint: the operator creates the per-site GitHub OAuth app)
2. L7's conversion
3. Open the Access gate (L5)
4. EmDash prep and bringup rerun with `runtime: emdash` (L4)
5. Setup claim, run by the agent in a headless browser
6. Gated import (L7's import script)
7. Gate close
8. First-boot checks 1 to 6
9. Agency acceptance
10. Go-live ready checkpoint

After the baseline `deployment-go-live`, two on-demand `dev-build-emdash` routes finish the launch. `go-live-checks` has the operator sign in once with GitHub on the domain, then the agent checks the domain. `client-acceptance` sends the client a real Editor invite email. After the client registers two passkeys and publishes one edit, the agent verifies it.

## Why
Clients need to edit their launched site. Today the four blueprints only ship a static site. The chart decided one extension that converts the reviewed static site and launches EmDash once on the same Worker, behind a verified gate until the agency admin owns setup, with proof that editing, publishing and caching work before the domain goes live.

## Done-criteria
1. `.claude/extensions/emdash-cms/extension.yaml` and `extension.md` exist. `extension.md` has `## Phase Contracts` and a `### Coverage` table. Every phase selects its subroutine with `route:` and `contributions: []`. The four blueprints list `emdash-cms` under `extension_points` at the attach points above. `advertising-landing-page.md` gains its first `extension_points` block. Each blueprint's prose and Phase Index name the extension, the on-demand `go-live-checks` route to run right after `deployment-go-live` and before `seo-audit-offer`, and `client-acceptance` after the client gets access. `bun test .claude/hooks/tests/extension-verify-gates.test.ts` passes, including "production extension registry and blueprint attach points verify cleanly".
2. `bun test .claude/hooks/tests/extension-selection-flow.test.ts` gains cases for each of the four blueprints. Selecting `emdash-cms` splices the extension phases right after the attach point and before `deployment-go-live`, and each inserted phase resolves its declared `route:` subroutine. Not selecting it leaves the phase list unchanged.
3. `bun test .claude/skills/dev-build-emdash/test/launch-preflight.test.ts` proves `runLaunchPreflight`:
   - It halts naming each missing `<LABEL>_*` and `EMDASH_OAUTH_GITHUB_*` env name, and never prints a value.
   - It halts with instructions when `<LABEL>_EMAIL_SENDER_DOMAIN` is empty, or when the sender check (recorded `GET /zones?name=` and `GET /zones/{zone}/email/sending/subdomains` responses) does not list it as enabled.
   - It halts when `public/images/brand/` lacks the logo or favicon and names the missing file.
   - It halts when deploy.yaml already has `runtime: emdash` and points to the L10 join extension.
   - It passes on a complete fixture. It prints the workers.dev OAuth callback `https://<worker>.<subdomain>.workers.dev/_emdash/api/auth/oauth/github/callback` and the note that the agency admin's GitHub account must carry `<LABEL>_EMDASH_ADMIN_EMAIL` as a verified email.
4. `bun test .claude/skills/dev-build-emdash/test/launch-sequence.test.ts` proves the ordering guards with recorded responses from the live run (criterion 8):
   - `gate-open` fails unless L5's read-back shows the Worker destination and both policies, and anonymous `GET /`, `GET /_emdash/admin/setup` and `POST /_emdash/api/setup/admin` all return 302 to the Access login.
   - `setup-claim` refuses unless the gate proof exists and `GET /_emdash/api/setup/status` says `step: start`. It fails unless `POST /_emdash/api/setup/admin/verify` and `GET /_emdash/api/auth/me` both show role 50, and unless the created token's scopes are exactly `["admin"]`. The token value appears in no captured stdout, stderr or evidence file.
   - `launch-import` refuses unless the users list holds exactly one user with role 50, and the manifest lists every seed collection slug.
   - `launch-import` accepts L7's receipt only with `verification: verified` and `receiptDigestValid: true`.
   - `gate-close` refuses before a verified receipt exists. After deletion it requires 0 list matches, anonymous setup `POST` 400 `SETUP_COMPLETE`, and `GET /_emdash/admin` 302 to `/_emdash/admin/login`. It removes `EMDASH_ACCESS_CLIENT_ID` and `EMDASH_ACCESS_CLIENT_SECRET` from the client `.env`.
5. `bun test .claude/skills/dev-build-emdash/test/first-boot.test.ts` proves `verify-first-boot.ts` against recorded responses and a local HTTP server. Each of these fails with a named finding:
   - a public page whose `cache-control` is not `no-cache`, whose repeat fetch is not `cf-cache-status: HIT` after a `MISS`, or that shows a `Cache-Tag` header
   - a Lens review widget present
   - a `GET /_emdash/api/settings` response that holds a site URL value
   - an image response other than `public, max-age=3600` or one carrying `stale-while-revalidate`
   - a collection list that differs from the seed
   - an anonymous cached page that changed after the admin-signed-in fetch
   - a draft visible to anonymous visitors
   - a publish not visible within 10 s
   - a field fixture that does not round-trip
   - no `scheduled` event in the recorded tail output
   A complete recording passes.
6. `bun test .claude/skills/dev-build-emdash/test/go-live-checks.test.ts` proves `verify-go-live.ts`:
   - It resolves the domain through `cloudflare-dns.com` DoH or pins the IP for `curl --resolve`, and never queries the system resolver.
   - It refuses to poll before deploy evidence shows the domain-creating deploy.
   - It expects workers.dev 404 unless deploy.yaml sets `workers_dev: true`, and then expects 200.
   - It fails when `sitemap.xml` or `robots.txt` names a host other than the canonical domain.
   - It fails when evidence lacks the deployed `EMDASH_SITE_URL`.
   - After the operator's GitHub sign-in, it fails when the users list holds a second user, or when `GET /_emdash/api/admin/users/{id}` for the setup admin lists no `github` OAuth account.
7. `bun test .claude/skills/dev-build-emdash/test/client-acceptance.test.ts` runs against L7's local EmDash fixture with no email provider, so the invite returns `inviteUrl`. It uses real requests and no mocked auth. It invites `{email, role: 40}`, accepts, registers a passkey through `/auth/invite/register-options` and `/auth/invite/complete`, then registers a second one through `/auth/passkey/register/options` and `/auth/passkey/register/verify`. It proves:
   - As that Editor, `POST /_emdash/api/settings` and `POST /_emdash/api/admin/api-tokens` return 403.
   - The Editor's signed-in page equals the anonymous page.
   - One Editor `PUT` and publish leaves a revision whose `authorId` is the Editor.
   - `verify-client-acceptance.ts` passes on this user (role 40, two credentials from `GET /_emdash/api/admin/users/{id}`, the revision, the served page). Before the second passkey it fails `CREDENTIALS_BELOW_TWO`.
   - After `POST /_emdash/api/admin/users/{id}/disable`, the Editor session gets 403 `ACCOUNT_DISABLED`.
8. An agent-run live launch on a throwaway two-page fixture site on the Tamdoma account runs every phase from preflight through go-live and the agent part of `go-live-checks`. No operator step runs beyond the recorded prerequisites. It leaves evidence under `.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/`, with date, deployed versions and capture commands. The evidence shows:
   - Gate: L5's read-back (Worker destination, both policies) and the three anonymous 302s.
   - Setup claim in headless Chromium through Playwright, with the service token in `extraHTTPHeaders` and a CDP virtual authenticator: `POST /_emdash/api/setup`, `POST /_emdash/api/setup/admin` with `<LABEL>_EMDASH_ADMIN_EMAIL`, `POST /_emdash/api/setup/admin/verify` role 50, passkey sign-in with `GET /_emdash/api/auth/me` role 50, then `POST /_emdash/api/admin/api-tokens` with scopes `["admin"]`. The token is stored in the client repo's gitignored `.env` as `EMDASH_TOKEN` and never printed.
   - L7's import with a verified receipt and its digests recorded.
   - Gate close: 0 list matches after deletion, `SETUP_COMPLETE`, and the login redirect.
   - All six first-boot checks and `form-integration` on the Worker preview URL. Check 1 resolves every ID in `src/emdash/entry-ids.json`. Check 3 reads `cf-cache-status` (MISS, then HIT), `cache-control: no-cache` and no visible `Cache-Tag`. Check 4 uses L9's functions and includes one stale-token write and one pending draft, both returned for review.
   - Acceptance as the admin over REST: block edit, add or reorder, image change, hidden draft, publish with warm-page refresh, and revert. A menu item edit and a site setting edit each show on anonymous cached pages within 10 s, on pages that were `HIT` before the edit. The admin-branding label check runs in headless Chromium with trace on and no video.
   - Go-live on the fixture hostname: DoH resolution, sitemap and robots on the domain, workers.dev 404, the deployed `EMDASH_SITE_URL`, anonymous `/_emdash/admin` 302 to login, bearer `GET /_emdash/api/manifest` 200 on the domain, and checks 2 and 3 rerun on the domain.

   The GitHub sign-in in `go-live-checks` and `client-acceptance` need real people, so this run stops before them. Criteria 6 and 7 prove their verifiers. Cleanup deletes the fixture Worker, D1, R2 buckets and KV namespace, and proves each delete by listing.
9. `bun run skills:scan --json`, `bun run contracts:verify`, `bun run hooks:typecheck` and `bun run framework:verify` pass, with `test:emdash-launch` registered in `package.json`.

## Credentials
Per registry account label `<LABEL>` (first agency `TAMDOMA`), in the framework `.env`:
- `<LABEL>_CF_ACCOUNT_ID`: Cloudflare account ID, from the dashboard account home.
- `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: Cloudflare API token with Workers Scripts, D1 Edit, R2 Edit, Workers KV Storage Edit, Access: Apps and Policies Edit, Access: Service Tokens Edit and Email Sending Edit. Created in My Profile > API Tokens.
- `<LABEL>_EMAIL_SENDER_DOMAIN`: the agency sender domain onboarded in Cloudflare Email Sending (first agency `sendemail.mdconsultingny.com`, probe `sendemail.tamdoma.ai`).
- `<LABEL>_EMDASH_ADMIN_EMAIL`: the agency admin email. The Access gate allows it, and the agent creates the setup admin with it. The agency admin's GitHub account must carry it as a verified email, so the go-live GitHub sign-in links to that admin. The operator chooses it.
- `<LABEL>_EMDASH_FOOTER_LABEL`: the admin footer text (first agency "Built by MD Consulting"). L7 writes it into the config.

Per client site, in the client repo's gitignored `.env`:
- `EMDASH_OAUTH_GITHUB_CLIENT_ID` and `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`: from the per-site GitHub OAuth app the operator creates in the agency GitHub org at the preflight checkpoint (GitHub has no API for it).
- `EMDASH_TOKEN`: admin API token with scope `admin`. The agent creates it at setup claim with `POST /_emdash/api/admin/api-tokens` and writes it here.
- `EMDASH_ADMIN_PASSKEY`: the setup admin's virtual passkey, exported with CDP `WebAuthn.getCredentials` at setup claim. Later phases restore it to sign in headless on workers.dev. It works only on workers.dev, its passkey RP ID.
- `EMDASH_ACCESS_CLIENT_ID` and `EMDASH_ACCESS_CLIENT_SECRET`: Access service token credentials. `gate-open` writes them from L5's create call and `gate-close` removes them.

Scripts read these names through `_shared/libraries/secret-env/index.ts` and print no values.

## Human-only prerequisites
Recorded before the leaf opens, owned by the operator:
- Workers Paid and Images Paid on the Tamdoma account.
- `sendemail.tamdoma.ai` onboarded in Email Sending.
- Zero Trust opened once.
- For the criterion 8 fixture, a GitHub OAuth app in the Tamdoma org with both the workers.dev and the fixture domain callbacks, and a fixture hostname on a Tamdoma zone.
