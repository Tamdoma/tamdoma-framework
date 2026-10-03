# Brief: emdash-launch

## What
Add the `emdash-cms` extension and offer it in all four blueprints: after `site-client-review` in `local-business-website.md`, and after `analytics-apply-execute` in `ecommerce-website.md`, `national-brand-website.md` and `advertising-landing-page.md`. When accepted, the extension runs before `deployment-go-live` in this order:
1. Launch preflight, before OAuth (checkpoint: the operator creates the per-site GitHub OAuth app) (A,B)
2. L7's conversion (checkpoint: the operator approves the conversion report and with it the push the launch makes, which replaces the static prep push checkpoint) (A,C)
3. The gated launch: one `launch-core.ts` process that runs the post-OAuth check, opens L5's gate, runs L4's prep and bring-up with `worker.runtime: emdash`, claims setup in a headless browser, runs L7's import and closes the gate. The Access credentials live only in that process's memory (A,B,C).
4. First-boot checks 1 to 6
5. Agency acceptance
6. Go-live ready checkpoint. It is always the last extension phase. L11 and L12 insert their own phases between agency acceptance and this one (A,B).

A crash while the gate is open is recovered by the on-demand `gate-close-recovery` route. It runs L5's `closeGate` from the gate record alone (A,B,C).

After the baseline `deployment-go-live`, two on-demand `dev-build-emdash` routes finish the launch. `go-live-checks` has the operator sign in once with GitHub on the domain, then the agent checks the domain. `client-acceptance` sends the client a real Editor invite email. After the client registers two passkeys and publishes one edit, the agent verifies it.

This leaf owns the spine command `bun run spine:emdash` and its gated-launch and launch-check stages (A,B).

## Why
Clients need to edit their launched site. Today the four blueprints only ship a static site. The chart decided one extension that converts the reviewed static site and launches EmDash once on the same Worker, behind a verified gate until the agency admin owns setup, with proof that editing, publishing and caching work before the domain goes live.

## Done-criteria
1. `.claude/extensions/emdash-cms/extension.yaml` and `extension.md` exist. `extension.md` has `## Phase Contracts` and a `### Coverage` table. Every phase selects its subroutine with `route:` and `contributions: []`. No phase passes a `runtime` input (A,C). `emdash-go-live-ready` is the last phase (A,B). The four blueprints list `emdash-cms` under `extension_points` at the attach points above. `advertising-landing-page.md` gains its first `extension_points` block. Each blueprint's prose and Phase Index name the extension, the on-demand `go-live-checks` route to run right after `deployment-go-live` and before `seo-audit-offer`, and `client-acceptance` after the client gets access. `bun test .claude/hooks/tests/extension-verify-gates.test.ts` passes, including "production extension registry and blueprint attach points verify cleanly".
2. `bun test .claude/hooks/tests/extension-selection-flow.test.ts` gains cases for each of the four blueprints. Selecting `emdash-cms` splices the extension phases right after the attach point and before `deployment-go-live`, and each inserted phase resolves its declared `route:` subroutine. Not selecting it leaves the phase list unchanged.
3. `bun test .claude/skills/dev-build-emdash/test/launch-preflight.test.ts` proves both preflight checks (A,B,C):
   - `runLaunchPreflight`, before OAuth, halts naming each empty env variable named by the account's registry `emdash` block (`email_sender_domain_env`, `admin_email_env`, `footer_label_env`), and never prints a value.
   - It halts when `public/images/brand/` lacks the logo or favicon and names the missing file.
   - It halts when the launch evidence records a verified import, and points to the L10 join extension. A rerun after it wrote `worker.runtime: emdash` passes (A).
   - It passes the reviewed static project, which has no `emdash` or `@emdash-cms/cloudflare` package yet (A,B).
   - It calls no Cloudflare API and reads no `EMDASH_OAUTH_GITHUB_*` value.
   - On a complete fixture it writes `worker.runtime: emdash` and `review.mode: off` into deploy.yaml. It prints the workers.dev OAuth callback `https://<worker>.<subdomain>.workers.dev/_emdash/api/auth/oauth/github/callback` and the note that the agency admin's GitHub account must carry the admin email as a verified email.
   - `runLaunch`'s pin check, after conversion and before `openGate`, passes a project pinned to an older exact `emdash` and `@emdash-cms/cloudflare` pair, and halts `EMDASH_PIN_INVALID` on a range or unequal pair (A,B).
   - The post-OAuth check is L4's `runEmdashPreflight(client, account, projectRoot)`, unchanged. With recorded responses, an empty `EMDASH_OAUTH_GITHUB_CLIENT_SECRET` or a sender not listed as enabled halts it, and `runLaunch` then calls neither `openGate` nor `runPrep`.
4. `bun test .claude/skills/dev-build-emdash/test/launch-sequence.test.ts` proves `runLaunch` with recorded responses from the live run (criterion 8):
   - One process calls, in order, `runEmdashPreflight`, the pin check (A,B), `openGate`, `proveGate`, `runPrep`, `commitExactFiles` over the conversion receipt's `written_paths`, `runBringUp(handoffPath, {accessHeaders})` (which pushes and confirms with `verifyRemoteProductionCommit`), `claimSetup`, `runSiteImport` and `closeGate`. Nothing is pushed before `proveGate` passes. `runBringUp` receives `accessHeaders(credentials)` and `runSiteImport` receives `emdashHeadersValue(credentials)` (A,B,C).
   - It stops before `runPrep` unless `proveGate` shows the Worker destination, both policies and anonymous `GET /`, `GET /_emdash/admin/setup` and `POST /_emdash/api/setup/admin` all 302 to the Access login.
   - `claimSetup` refuses unless `GET /_emdash/api/setup/status` says `step: start`. It fails unless `POST /_emdash/api/setup/admin/verify` and `GET /_emdash/api/auth/me` both show role 50, and unless the created token's scopes are exactly `["admin"]`.
   - The import refuses unless the users list holds exactly one user with role 50, and the manifest lists every seed collection slug. It accepts L7's receipt only with `verification: verified` and `receiptDigestValid: true`.
   - `closeGate` is not called before a verified receipt exists. After it, the run requires anonymous setup `POST` 400 `SETUP_COMPLETE` and `GET /_emdash/admin` 302 to `/_emdash/admin/login`.
   - After a full recorded run, neither the Access client ID nor its secret appears in stdout, stderr, the client `.env`, the gate record or any evidence file, and the client `.env` gains no `EMDASH_ACCESS_*` name. `EMDASH_TOKEN` is stored only in the gitignored client `.env` (criterion 8) and appears in no stdout, stderr, gate record or evidence file (A,B,C).
   - An open gate record at `<dirname(project-config)>/access-gate.json` makes `openGate` halt with `ACCESS_GATE_ALREADY_OPEN`, and the message names `gate-close-recovery` (A,C).
   - `gate-close-recovery` calls `closeGate(client, record, recordPath)` with no credentials when `launch.json` records the static Worker still serving, a claimed setup or a verified import. It halts with `LAUNCH_RECOVERY_UNSAFE` and closes nothing when EmDash is deployed and setup is unclaimed. A rerun after recovery skips a recorded claim once `GET /_emdash/api/auth/me` with `EMDASH_TOKEN` returns role 50 (A).
5. `bun test .claude/skills/dev-build-emdash/test/first-boot.test.ts` proves `verify-first-boot.ts` against recorded responses and a local HTTP server. Each of these fails with a named finding:
   - a public page whose `cache-control` is not `no-cache`, whose repeat fetch is not `cf-cache-status: HIT` after a `MISS`, or that shows a `Cache-Tag` header
   - a Lens review widget present
   - a `GET /_emdash/api/settings` response that holds a site URL value
   - an image response other than `public, max-age=3600` or one carrying `stale-while-revalidate`
   - a collection list that differs from the seed
   - an anonymous cached page that changed after the admin-signed-in fetch
   - a draft visible to anonymous visitors
   - a publish not visible within 10 s
   - a warm `/sitemap.xml` unchanged after a publish, a noindex write or a delete (`SITEMAP_STALE`) (A,B)
   - a field fixture that does not round-trip
   - no `scheduled` event in the recorded tail output
   A complete recording passes.
6. `bun test .claude/skills/dev-build-emdash/test/go-live-checks.test.ts` proves `verify-go-live.ts`:
   - It resolves the domain through `cloudflare-dns.com` DoH or pins the IP for `curl --resolve`, and never queries the system resolver.
   - It refuses to poll before deploy evidence shows the domain-creating deploy.
   - It expects workers.dev 404 unless deploy.yaml sets `workers_dev_post_go_live: keep_enabled`, and then expects 200 (A,C).
   - It fails when `sitemap.xml` or `robots.txt` names a host other than the canonical domain.
   - It fails when evidence lacks the deployed `EMDASH_SITE_URL`.
   - It fails when a media file on the domain lacks `Cache-Control: public, max-age=3600` or carries `stale-while-revalidate` (A).
   - After the operator's GitHub sign-in, it halts with `GITHUB_SECOND_USER` when the users list holds a second user, and fails when `GET /_emdash/api/admin/users/{id}` for the setup admin lists no `github` OAuth account (A).
7. `bun test .claude/skills/dev-build-emdash/test/client-acceptance.test.ts` runs against L7's local EmDash fixture with no email provider, so the invite returns `inviteUrl`. It uses real requests and no mocked auth. It invites `{email, role: 40}`, accepts, registers a passkey through `/auth/invite/register-options` and `/auth/invite/complete`, then registers a second one through `/auth/passkey/register/options` and `/auth/passkey/register/verify`. It proves:
   - As that Editor, `POST /_emdash/api/settings` and `POST /_emdash/api/admin/api-tokens` return 403.
   - The Editor's signed-in page equals the anonymous page.
   - One Editor `PUT` and publish leaves a revision whose `authorId` is the Editor.
   - `verify-client-acceptance.ts` passes on this user (role 40, two credentials from `GET /_emdash/api/admin/users/{id}`, the revision, the served page). Before the second passkey it fails `CREDENTIALS_BELOW_TWO`.
   - After `POST /_emdash/api/admin/users/{id}/disable`, the Editor session gets 403 `ACCOUNT_DISABLED`.

   The same local fixture proves `openAdminSession` (A,B,C): after setup it exports the admin passkey, then two restored sessions run in sequence. Each restores with the saved count plus 1000, signs in, reads `GET /_emdash/api/auth/me` role 50, and saves the newly exported `signCount`. The saved count after the second session is higher than after the first. A restore with the raw saved count and no step is rejected by the server, which shows the step is needed.
8. An agent-run live launch on a throwaway two-page fixture site on the Tamdoma account runs every phase from preflight through go-live and the agent part of `go-live-checks`. No operator step runs beyond the recorded prerequisites. It leaves evidence under `.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/`, with date, deployed versions and capture commands. The evidence shows:
   - Gate: L5's read-back (Worker destination, both policies) and the three anonymous 302s, all from the one `launch-core.ts` process (A).
   - Setup claim in headless Chromium through Playwright, with `accessHeaders(credentials)` in `extraHTTPHeaders` and a CDP virtual authenticator: `POST /_emdash/api/setup`, `POST /_emdash/api/setup/admin` with the admin email, `POST /_emdash/api/setup/admin/verify` role 50, passkey sign-in with `GET /_emdash/api/auth/me` role 50, then `POST /_emdash/api/admin/api-tokens` with scopes `["admin"]`. The token is stored in the client repo's gitignored `.env` as `EMDASH_TOKEN` and never printed.
   - L7's import with a verified receipt and its digests recorded.
   - Gate close: 0 list matches after deletion, `SETUP_COMPLETE`, and the login redirect.
   - All six first-boot checks and `form-integration` on the Worker preview URL. Check 1 resolves every ID in `src/emdash/entry-ids.json`. Check 3 reads `cf-cache-status` (MISS, then HIT), `cache-control: no-cache` and no visible `Cache-Tag`. Check 4 uses L9's functions and includes one stale-token write and one pending draft, both returned for review. A warm `/sitemap.xml` refreshes after a publish, a noindex write and a delete (A,B).
   - Acceptance as the admin over REST: block edit, add or reorder, image change, hidden draft, publish with warm-page refresh, and revert. A menu item edit and a site setting edit each show on anonymous cached pages within 10 s, on pages that were `HIT` before the edit. The admin-branding label check runs in headless Chromium with trace on and no video.
   - Go-live on the fixture hostname: DoH resolution, sitemap and robots on the domain, workers.dev 404, the deployed `EMDASH_SITE_URL`, anonymous `/_emdash/admin` 302 to login, bearer `GET /_emdash/api/manifest` 200 on the domain, a media file with `public, max-age=3600`, and checks 2 and 3 rerun on the domain.

   The GitHub sign-in in `go-live-checks` and `client-acceptance` need real people, so this run stops before them. Criteria 6 and 7 prove their verifiers. Cleanup deletes the fixture Worker, custom domain, D1, R2 buckets, KV namespace, GitHub repo and Builds trigger, and proves each delete by listing (operations S10, deploy-runtime S9) (A).

   Repair scope: in-branch fixes to L4, L5, L7 or L9 code only when no locked decision changes, no feature is added and no acceptance rule changes, each with a fail-first test in the owning code's tests. Final proof is this evidence at the final commit. Stand-ins never count (A,B).
9. `bun run spine:emdash` runs the stage table in `CHART.md` (A,B). This leaf replaces L7's local ungated import in stage 2 with the gated launch: `runLaunch` against a second local EmDash, with the real setup claim in headless Chromium and the real `runSiteImport`, and with L4 and L5 calls replaying outputs recorded in criterion 8. It adds stage 4, launch checks: `verify-first-boot.ts` checks 1, 4, 5 and the admin sign-in of check 6 on that local site, and checks 2 and 3 on the recorded deployed responses. The spine exits non-zero on any failed stage, and `spine-report.json` names each stage as real or recorded with its source.
10. `bun run skills:scan --json`, `bun run contracts:verify`, `bun run hooks:typecheck` and `bun run framework:verify` pass, with `test:emdash-launch` registered in `package.json`.

## Credentials
Per agency, in the framework `.env`. The names come from the deploy accounts registry, never from the label (A):
- `cf_account_id_env` and `cf_api_token_env` (first agency `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`): Cloudflare account ID from the dashboard account home, and an API token with Workers Scripts, D1 Edit, R2 Edit, Workers KV Storage Edit, Access: Apps and Policies Edit, Access: Service Tokens Edit and Email Sending Edit, created in My Profile > API Tokens.
- `emdash.email_sender_domain_env`: the agency sender domain onboarded in Cloudflare Email Sending (first agency `sendemail.mdconsultingny.com`, probe `sendemail.tamdoma.ai`).
- `emdash.admin_email_env`: the agency admin email. The Access gate allows it, and the agent creates the setup admin with it. The agency admin's GitHub account must carry it as a verified email, so the go-live GitHub sign-in links to that admin. The operator chooses it. This leaf reads it with `readSecret` and passes the value to L5's `workerGatePlan` (A).
- `emdash.footer_label_env`: the admin footer text (first agency "Built by MD Consulting"). L7 writes it into the config.

Per client site, in the client repo's gitignored `.env`:
- `EMDASH_OAUTH_GITHUB_CLIENT_ID` and `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`: from the per-site GitHub OAuth app the operator creates in the agency GitHub org at the preflight checkpoint (GitHub has no API for it).
- `EMDASH_TOKEN`: admin API token with scope `admin`. The agent creates it at setup claim with `POST /_emdash/api/admin/api-tokens` and writes it here.
- `EMDASH_ADMIN_PASSKEY`: the setup admin's virtual passkey, exported with CDP `WebAuthn.getCredentials` at setup claim and re-exported after every sign-in. Later phases restore it to sign in headless on workers.dev. It works only on workers.dev, its passkey RP ID.

The Access service token is never stored. It lives only in the `launch-core.ts` process that opened the gate (A,B,C).

Scripts read these names through `_shared/libraries/secret-env/index.ts` and print no values.

## Human-only prerequisites
Recorded before the leaf opens, owned by the operator:
- Workers Paid and Images Paid on the Tamdoma account.
- `sendemail.tamdoma.ai` onboarded in Email Sending.
- Zero Trust opened once.
- For the criterion 8 fixture, a GitHub OAuth app in the Tamdoma org with both the workers.dev and the fixture domain callbacks, and a fixture hostname on a Tamdoma zone.
