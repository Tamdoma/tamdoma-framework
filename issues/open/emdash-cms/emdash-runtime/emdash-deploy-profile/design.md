# Design: emdash-deploy-profile

## Binding decisions, verbatim

### deploy-runtime
Operator 2026-09-29, verbatim: "2a | 3a" and "1a (02)". Q1 was answered after the operator asked for the deploy skill's name (`dev-cf-workers-deploy`).
- 1a: `dev-cf-workers-deploy` gains `runtime: static|emdash` in the project deploy config. `static` is the default and is unchanged. `emdash` renders the Worker entry, bindings, cron, placement and `EMDASH_SITE_URL`, sets secrets from environment variables named in the accounts registry, replaces `main_absent` with an entry-file proof, and inspects `.wrangler/deploy/config.json` on every step. Pitfalls recorded in the merge also carry: exact wrangler 4.125.x run from the project, compressed size limit, five cron triggers per free account, Builds trigger audit, slow first response, 10 D1 per free account. The extension's deploy is a bringup rerun on the existing workers.dev Worker with `runtime: emdash`. It adds no new public deploy action (attach-point rebuttal B). Foreclosed: 1b separate EmDash deploy skill.
- 2a: moot under the revised attach point. Client review runs on the static site, so Lens never wraps EmDash pages. The extension turns the static review wrapper off before converting (attach-point B), and the kit's `src/worker.ts` has one variant.
- 3a: one permanent Worker, D1 and R2. Content is imported once, after client review. At go-live `EMDASH_SITE_URL` and Astro `site` change to the real domain, the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Evidence records the deployed `EMDASH_SITE_URL`. The OAuth callback list includes both addresses. Custom-domain attach keeps Worker variables. Rollback keeps D1 and R2 under an explicit recovery policy because a static rollback serves stale content (attach-point B). Branch previews are off or isolated. Foreclosed: 3b separate preview and production stacks.

This leaf owns 1a whole, the `EMDASH_SITE_URL` switch and evidence of 3a, and "branch previews off" from 3a. The admin, OAuth, media and cache-purge checks at go-live belong to L8 `emdash-launch`. The Astro `site` change at go-live belongs to L6 `emdash-kit`. "Rollback keeps D1 and R2 under an explicit recovery policy" belongs to L13 `emdash-upgrade-route`. (A,C) 2a needs nothing here.

### editor-access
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

This leaf owns these parts:
- the preflight checks for Access permissions (1a) and the sender domain (3a revised)
- `wrangler secret put` from env (2a)
- the `.env.example` template, plus the registry env names for `<LABEL>_EMAIL_SENDER_DOMAIN` and `<LABEL>_EMDASH_ADMIN_EMAIL` (3a revised, n8)

The Access calls themselves belong to L5 `emdash-access-gate`. Q1 and 4a belong to L8.

### media
Partial answer, operator 2026-09-29, verbatim: "1a | 2a | 3a - But this is only for the images that are added through M dash, am I correct? We are already optimizing images inside of the framework as a part of the build. | 3a"
- 1a: images in exported `src/data` fields (hero, block, gallery, OG) go to EmDash media through `$media`, with bytes unchanged. Icons, SVG backgrounds, patterns and component-only images stay site files. Every block image gets a sibling alt field prefilled from `src/data`, and media rows carry alt as the picker default. Logo and favicon stay site files rendered by the kit, and the Logo and Favicon settings stay empty, because EmDash serves SVG only as a download (media/image-endpoint.ts:59-70). This revises content-model 2a. Foreclosed: 1b everything in EmDash, 1c logo in settings.
- 2a: EmDash `Image` with the `IMAGES` binding, dimensions, `sizes`, hero priority and lazy loading. A kit middleware rule sets `public, max-age=3600` on image responses, with no `stale-while-revalidate`. The comparison proves original digests, alt, rendered dimensions, crop and a per-image size budget. Foreclosed: 2b purge on replace, 2c pre-made sizes or originals.
- 3a: no special large-site path. The limit is per file, and conversion fails any image over 20 MB before seeding. Foreclosed: 3b raised `maxUploadSize`, 3c direct R2 copy.
- Q1 (Images Paid or free) held: the operator asked whether resizing covers only images added through EmDash.

Taken, operator 2026-09-29, verbatim: "q1 - pay.", after A clarified that resizing covers every content image in EmDash, including imported ones, from launch.
- 1a, 2a, 3a as recorded under Partial answer.
- Q1 pay: Cloudflare Images Paid is turned on for every account that hosts EmDash sites. This is a human-only prerequisite owned by the operator, once per account, and the bringup preflight checks it before the EmDash deploy. Foreclosed: free plan with monitoring.

This leaf owns the `IMAGES` binding in the rendered config (2a) and the Images Paid preflight check (Q1). 1a, 3a and the rest of 2a belong to L6 `emdash-kit` and L7 `emdash-conversion`.

### landing-fleet
Operator 2026-09-29, verbatim: "1b | 2a | 3a"
- 1b: one EmDash site per client holds all of that client's EmDash landing offers, on one landing domain, each offer at `/{offer-slug}`. The client has one login. Accepted costs: one client repo instead of one per offer, namespaced offer design tokens and components, and an add-offer path that adds an offer to a live site without touching running offers. Details go to fork `landing-hub`. Foreclosed: 1a site per offer, 1c subdomain per offer.
- 2a: Workers Paid on every account that hosts EmDash sites, next to Images Paid. A human-only operator prerequisite per account, checked at the bringup preflight. Foreclosed: 2b free accounts.
- 3a: an ended offer is unpublished, its path redirects through the chosen redirect paths (EmDash for on-site, the Worker table for off-site) or returns 410, legal pages stay reachable, data stays. Deletion is a separate agency retention decision. Foreclosed: 3b teardown, 3c live "offer ended" page.

This leaf owns the Workers Paid preflight check (2a). 1b and 3a belong to L10 `emdash-offer-join` and L6.

### runtime-shape
Operator 2026-09-29, verbatim: "I agree with your input on keeping src/data as the source of truth."
Meaning: `src/data` is the source of truth until import. Writer skills write `src/data` from then on, and old markdown is not synced. After import, EmDash is the source of truth, and nothing syncs back. One mapping script serves import and any later framework edit.

Operator 2026-09-29, verbatim: "1a - we need the optimum for users right away. Make sure we're using the EmDash way of doing this. | 2a | 3a - this needs to be fast and performant | 4a | 5a"
- 1a: live pages with EmDash's own Cloudflare cache (`cacheCloudflare()`, explicit `routeRules`, `Astro.cache.set(cacheHint)` on every page) and Worker placement near D1. Reason: best visitor speed from day one. Foreclosed: 1b no cache (B), 1c rebuild on publish.
- 2a: convert the verified static site with a deterministic script. Component roles map to EmDash block types, fields come from a fixed allowlist, content is filled locally and compared, then `emdash site export` / `site import`. Foreclosed: 2b EmDash-shaped extraction.
- 3a: one extension attached after `deployment-bringup` in all four blueprints. Reason: must be fast and performant. Foreclosed: 3b two extensions, 3c staged-extension mechanism.
- 4a: the agency admin completes setup on the preview address with GitHub or Google sign-in, then adds a passkey after go-live. Foreclosed: setup delayed to go-live.
- 5a: the `extension-routing` chart ships first, then this chart.

Revision, operator 2026-09-29, verbatim: "1a (02)", answering the attach-point round (`../slots/attach-point-merged.md`, rebuttals `../slots/attach-point-rebuttal-{B,C}.md`).
- 3a revised: the extension attaches after client review, before go-live. That is after `site-client-review` in local-business and after `analytics-apply-execute` in ecommerce, national-brand and advertising-landing-page. Client review, Lens and review repairs stay static and write `src/data`. The extension then deploys the EmDash profile to the same workers.dev Worker, the agency admin claims setup behind a verified access gate, `site import` runs once, first-boot checks and an editor-acceptance checkpoint (sign in, edit, publish, check the page) run, and go-live attaches the domain once to the EmDash site. SEO audit, fixes and indexing run on EmDash. Reason: review stays on the static site the operator set up, and one production launch ships the final runtime. Foreclosed: O3 attach after bringup (B's first choice), O1 attach after `url-indexing`.
- 4a stands: GitHub or Google first admin on workers.dev, passkeys after go-live.

This leaf owns two parts: Worker placement near D1 (1a), and the rule that the EmDash deploy reruns bring_up on the same workers.dev Worker (3a revised). The cache code belongs to L6. The extension phase belongs to L8.

### operations (N9 only)
Operator 2026-09-29, verbatim: "n4 - lock" and "n9 - this is per project, a variable"
- N4 lock: the backup bucket on the main account gets an R2 bucket lock rule with 30-day retention. Bucket lock create and a refused delete are probes.
- N9: the alert inbox is a per-project value in the project's deploy config, not one agency inbox. The hourly health run and the daily backup send their alerts to it. Cloudflare's own account notifications stay account-wide.

This leaf owns the deploy config field for N9 (`worker.emdash.alert_inbox`). N4 lock belongs to L11 `emdash-fleet-backup`. The rest of the operations Taken is excluded below.

### Probe rules, verbatim from the forks
deploy-runtime Probes:
- S2 EmDash deploy, first try: "Rule for L4: the deploy token needs Workers KV Storage Edit. The deployer creates the session namespace itself and writes its ID into `wrangler.jsonc`, and never relies on wrangler's interactive auto-provisioning."
- S2 EmDash deploy, second try: "Wrangler also prints a presigned R2 download URL valid for one hour, so backup scripts must not log wrangler's export output as-is."
- S3 setup precondition: "Rule for L4: the deploy profile sets `EMDASH_SITE_URL` to the workers.dev address before setup, and L8 switches it to the domain at go-live."
- S4 Workers Builds: "Rule for L4: the deploy profile sets the build variable `BUN_VERSION` to the Bun version that wrote the lockfile, and bringup fails if the first build fails."
- S4 custom domain: "With `routes` set, the workers.dev address returns 404 (wrangler turns `workers_dev` off when routes exist and it is unset). Rule for L8: go-live expects this, or sets `workers_dev: true` if preview access is wanted." And: "Go-live checks resolve through `cloudflare-dns.com` DoH or pin the IP with `curl --resolve`, and never poll before the deploy that creates the domain."
- S5 Agent-run Cloudflare calls: "Rule for L4: the paid-plan check cannot use `GET /subscriptions` with the build token. It either needs a billing-read permission added to the token, or it stays a recorded human-only prerequisite. L12 reads Worker health through GraphQL `workersInvocationsAdaptive`, not the observability query. The sender check reads `GET /zones/{zone}/email/sending/subdomains` on the sender domain's zone. `runtime: emdash` always declares `send_email: [{name: "EMAIL"}]` when the kit configures `cloudflareEmail`."
- S5 `send_email` binding: "a Worker built with the `cloudflareEmail` plugin but deployed with `send_email: []` answered `POST /_emdash/api/auth/invite` with 500 `INVITE_CREATE_ERROR`. The tail shows `send_email binding "EMAIL" not found`. EmDash does not fall back to an invite link."

editor-access Probes:
- S7 Email provider and invites: "With `cloudflareEmail` as the only `email:deliver` provider, EmDash selected it automatically on a fresh site (`plugins/hooks.ts:1550`, rule 3 "only one active provider → auto-select"). No admin selection was made, and the invite tried to send through it. The one-time "Settings > Email" operator step is not needed with one provider."

How this leaf applies them:
- The paid-plan check takes the billing-read option, because the Taken (media Q1, landing-fleet 2a) requires the bringup preflight to check both plans. The operator adds Billing Read to the build token (see Credentials in the brief). `GET /accounts/{id}/subscriptions` returned 200 with the permission added (deploy-runtime S11), and S11 records the fields that identify Workers Paid and Images Paid (A). The preflight matches on those fields, and the unit test fixture is that captured response. A 403 halts with `EMDASH_TOKEN_PERMISSION_MISSING` naming Billing Read.
- The sender check calls `GET /zones?name=<zone>` for the sender domain's zone, then `GET /zones/{zone}/email/sending/subdomains`, and requires an enabled entry equal to the sender domain.
- `renderEmdashWranglerConfig` always emits `send_email: [{name: "EMAIL"}]`. It has no option to leave it out, because the kit always configures `cloudflareEmail` (L6) and a missing binding breaks invites with 500.
- The restore drill is the one exception, by the operations S4 rule for L11 (no cron and no `send_email`). It gets its own pure `renderEmdashDrillConfig`, not a mode flag on the production renderer. The drill Worker serves anonymous reads only, so the invite failure cannot occur there. (A,B,C)
- No Email activation step exists in this leaf or its callers. One provider auto-selects.
- The go-live rule is addressed to L8, but this leaf's `go_live` code performs the switch. So this leaf renders `workers_dev: true` only for `keep_enabled`, keeps the existing DoH readiness in `scripts/libraries/domain-readiness.ts`, and never polls the domain before the deploy that creates it. The OAuth callback step and the domain sign-in stay with L8.

## Excluded binding decisions
- admin-branding: the footer label and admin labels are kit and launch config (L6, L8). The deploy profile renders no admin branding.
- content-authority: REST content fixes belong to L9 `emdash-content-fixes`.
- content-model: collections, blocks and seed shape belong to L6 and L7.
- landing-hub: join mode and the add-to-site extension belong to L2 `offer-join-deploy` and L10.
- landing-multi-offer: static offer walks belong to L1 to L3.
- operations (except N9): backup, upgrade and health belong to L11, L12 and L13.
- scope: product, blog and landing scope set no deploy behavior.
- seo-surfaces: sitemap, robots, redirects and headers are kit code (L6). The deploy profile renders none of them. With `worker.runtime: emdash`, prep skips the static profile's `assertSitemapFinalizerPair` and `_headers` write, because the kit has no `@astrojs/sitemap` and its middleware sets the headers. (A,C)
- verification: the seed, crawl compare and first-boot checks belong to L7 and L8.
- Probe rules not applying here: Cache (L6), Seed options (L6, L7), Setup seed (L6, L7), Import (L7), `$media` (L7), PUT round-trip (L7), Backup and restore (L11, L12), Evidence of publish (L8, L9), deploy-runtime S6 local site URL (L6, L7), editor-access S6 agent-only launch (L8).

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

How each rule applies here:
- Never mock auth: live runs use the real `TAMDOMA` token. Unit tests inject `CfRestClient` and runner fakes only for halt shaping, never for auth proof.
- Server-side authorization on every non-public path: this leaf deploys no auth code. EmDash owns admin authorization. The Access gate is L5's.
- State changes as real backend mutations: D1, R2, KV, secrets, triggers and the site URL switch are proven by read-back calls, never by command output.
- No hardcoded secrets: every secret is read from env names in the registry, passed on stdin, and redacted in `invocations`.
- No vanity tests: each test targets a halt or a rendered binding that a live run would otherwise find late.
- Negative and edge cases: missing entry file, a wrong redirect config, a missing resource ID, each missing permission, a failing plan check, empty env values, a wrong wrangler version, and a first Build failure.
- End-to-end flow: bring-up is a non-browser flow. The live run in criterion 5 is the real invocation, and its evidence file is the artifact. There is no browser flow, so no Playwright here.
- Cheapest sufficient test: renderer and preflight are unit tests. Only resource creation, `BUN_VERSION`, the first Build and the site URL switch need a live run, because no smaller test proves Cloudflare accepts them.
- Chain triggers: the rendered config and the deploy config block are consumed by L8, L11, L12 and L13. This leaf records the real `.wrangler/deploy/config.json` and `dist/server/wrangler.json` from the live run as a test fixture, with date and capture command, for those consumers to replay.
- Slow or live-run fixes: the live runs may fix another leaf's bug in-branch only under the standing rule, with a fail-first test in that code's own tests.
- Writer and checker share one rule: `renderEmdashWranglerConfig` and `assertEmdashDeployedConfig` read one binding list constant, `EMDASH_REQUIRED_BINDINGS`. `EMDASH_DRILL_BINDINGS` is that list without `EMAIL`, and `renderEmdashDrillConfig` reads it. The checker takes the list as an argument. (A,B,C)
- Agent-owned work: Workers Paid, Images Paid, the sender domain, Zero Trust opening and Billing Read on the build token are human-only prerequisites recorded before the leaf opens. The OAuth app is L8's checkpoint. Everything else here is agent work.
- Secrets in the consumer repo `.env`: env values come from the client repo `.env` that Bun loads. No vault is added.

## Leaf architecture

### Owned surfaces
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`: add optional `worker.runtime` enum `static|emdash` and `worker.emdash`. `_schema_version` stays `4.0.0`, because absent means static and old files stay valid. `worker.emdash` fields:
  - `d1_database_name`, `media_bucket_name`, `session_kv_title`
  - `placement` (one of `{region}`, `{host}` or `{hostname}`)
  - `site_url` (the workers.dev URL until go-live)
  - `bun_version`
  - `alert_inbox`
  - `resources` (optional): `d1_database_id`, `session_kv_id`, `worker_tag` (A,C)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json`: add an optional `emdash` block per account with `email_sender_domain_env`, `admin_email_env`, `footer_label_env`, `backup_bucket_env` and `worker_secret_envs` (array, default `["EMDASH_OAUTH_GITHUB_CLIENT_ID", "EMDASH_OAUTH_GITHUB_CLIENT_SECRET"]`). Also update `data/deploy-accounts.example.yaml`. This leaf reads only `email_sender_domain_env` and `worker_secret_envs`. The other three names are read by their consumers (A,B,C).
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt`: a new exact wrangler pin for the EmDash profile. `data/wrangler-version.txt` stays for static.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`: add the `ProjectDeployConfig.worker.runtime` and `worker.emdash` types. Add the owned region `emdash_resources` with path `["worker","emdash","resources"]`, presence optional, owner and writer `bring_up`, so prep reruns keep the IDs. Also add `EmdashEntryProof`, `EmdashBringUpEvidence` (extends `BringUpEvidence` with resource IDs, secret names, `bun_version`, `preview_trigger_removed`, `first_response_seconds`) and `GoLiveEvidence.emdash_site_url`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (new):
  - `EMDASH_REQUIRED_BINDINGS` and `EMDASH_DRILL_BINDINGS` (the same list without `EMAIL`) (A,B,C)
  - `renderEmdashWranglerConfig(input: EmdashWranglerInput): EmdashWranglerConfig`. The input carries name, `compatibility_date`, D1 name and ID, media bucket, KV ID, placement, site URL, `crons: string[]`, `workers_dev: boolean` and `routes`. It is pure. It always emits `send_email: [{name: "EMAIL"}]`.
  - `renderEmdashDrillConfig(input: EmdashDrillInput): EmdashWranglerConfig`. The input carries name, `compatibility_date`, D1 name and ID, media bucket, KV ID and site URL. It is pure. It emits the `EMDASH_DRILL_BINDINGS`, no `send_email`, `triggers.crons: []` and `workers_dev: true`. It shares the binding builders with `renderEmdashWranglerConfig`. (A,B,C)
  - `assertEmdashDeployedConfig(projectRoot, requiredBindings: readonly EmdashBinding[]): Promise<EmdashEntryProof>`, which reads `.wrangler/deploy/config.json`, follows `configPath` to `dist/server/wrangler.json`, and checks `main` and every binding in `requiredBindings`. Callers pass `EMDASH_REQUIRED_BINDINGS` or `EMDASH_DRILL_BINDINGS`. (A,B,C)
  - `resolveEmdashAccount(registry, config): ResolvedEmdashAccount`, which returns only the sender domain and `worker_secret_envs`, and halts when the sender domain is empty. (A,B,C)
  - `runEmdashPreflight(client, account, projectRoot): Promise<EmdashPreflightEvidence>`, exported by that name for L8 (A). It runs checks 1 to 5 of flow step 2. The size check runs in `runBringUp` after the first build.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`: change `createWranglerRunner(account, dryRun)` to `createWranglerRunner(account, dryRun, projectRoot)`. Today it spawns `wrangler` from PATH with no cwd (`wrangler-runner.ts:24`), and the agency machine has no wrangler on PATH. The new form spawns `<projectRoot>/node_modules/.bin/wrangler` with `cwd: projectRoot` and the same three env names. It halts `WRANGLER_NOT_INSTALLED` when that file is missing, before any spawn. Both existing call sites (`deploy-core.ts:1530` and `deploy-core.ts:1881`) pass the handoff's project root. deploy-runtime S9 proves this form: project-local wrangler 4.143.1 with the build token, `cwd` at the project. (A,B)
  It adds two methods:
  - `secretPut(name, envName)`, which writes `process.env[envName]` to stdin
  - `exportToFile(args, outputPath)`, which records `"[d1 export output discarded]"` for stdout and stderr

  Static and EmDash projects use the same runner. There is no second runner. (A,B)
- `.claude/skills/dev-build-astro/kit/pattern-package.json`: add `devDependencies.wrangler` `4.143.1`, so static projects have the project-local wrangler the runner spawns. It is a one-line file overlap with L6's kit work. (A,B)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`: add these calls:
  - `setTriggerBuildVariables(triggerUuid, vars: Record<string,string>)`. The existing `setTriggerBuildEnvironment` delegates to it with `{SITE}`.
  - `listWorkerTriggers(workerTag)` and `deleteBuildTrigger(triggerUuid)`
  - `listKvNamespaces()`
  - `workerSettings(scriptName)`, which reads plain-text vars
  - `zoneByName(name)` and `listEmailSendingSubdomains(zoneId)`
  - `accountSubscriptions()`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`: add these codes:
  - `EMDASH_ENTRY_PROOF_FAILED`, `EMDASH_PLAN_MISSING`, `EMDASH_TOKEN_PERMISSION_MISSING`
  - `EMDASH_SENDER_DOMAIN_INVALID`, `EMDASH_SECRET_ENV_MISSING`, `EMDASH_RESOURCE_CREATE_FAILED`
  - `EMDASH_BUILD_FAILED`, `EMDASH_SITE_URL_MISMATCH`
  - `WRANGLER_NOT_INSTALLED` (A,B)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`:
  - `projectConfigFromPrep` and `wranglerConfigFromProject` branch on `worker.runtime`.
  - `runPrep` with emdash skips `detectAllNoindexDist`, `assertSitemapFinalizerPair` (line 1166), the `_headers` write (line 1146) and `installReviewWrapper`. It renders no config and runs no build. (A,B,C) `runBringUp` and `runGoLive` follow the flow below.
  - The signature becomes `runBringUp(handoffPath: string, deps: {accessHeaders?: Record<string, string>} = {})`. Today it takes only `handoffPath` (line 1519). (A,C)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` and `subroutines/validation/preflight.md`: document `runtime` and the new halt codes. No new route or action.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` plus `test/emdash-profile.test.ts` (new), and fixtures under `test/fixtures/emdash-project/`, including the recorded `.wrangler/deploy/config.json` and `dist/server/wrangler.json`.
- `package.json`: `test:cf-workers-deploy` runs `bun test ./.claude/skills/dev-cf-workers-deploy/test/`, so the new test files run. `skills:typecheck` gains `emdash-profile.ts` and `emdash-profile.test.ts`. L5 adds its own files to the same line, which is file overlap. (A,C)
- `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (new): the commented "EmDash (per registry account label)" section with `<LABEL>_EMAIL_SENDER_DOMAIN`, `<LABEL>_EMDASH_ADMIN_EMAIL`, `<LABEL>_EMDASH_FOOTER_LABEL` and `<LABEL>_EMDASH_BACKUP_BUCKET`, a `TAMDOMA_` example, plus the per-site `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET` and `EMDASH_TOKEN`. Preflight halt messages point at it. The repo's `.claude/settings.json` denies agent Read and Edit on `**/.env.*`, so the leaf cannot edit the root `.env.example`. The operator appends this file's text to `.env.example` after merge. That append is outside this leaf's criteria.

### Flow with `runtime: emdash`
Resource allocation comes before any step that renders `wrangler.jsonc` or builds, because the renderer halts without IDs. (A,B)
1. Prep writes `deploy.yaml` with `worker.emdash`. `site_url` is `https://<worker>.<subdomain>.workers.dev`. `bun_version` is read from the project's `packageManager` field or `bun --version` when that writes the lockfile, and halts if neither matches. Prep checks that `src/worker.ts` exists. It renders no config and runs no build. (A,B)
2. Bring-up preflight (`runEmdashPreflight`) runs these checks. None of them needs a build. (A,B)
   1. Workers Paid and Images Paid through `accountSubscriptions()` (`GET /accounts/{id}/subscriptions`, Billing Read), matched per deploy-runtime S11: Workers Paid is an entry with `rate_plan.id == "workers_paid"` and `state == "Paid"`, Images Paid is an entry with `product.name == "prod_stream"`, `rate_plan.id` starting with `images_` and `state == "Paid"`. (A)
   2. Token permissions by one read per surface: `GET /workers/scripts`, `/d1/database`, `/r2/buckets`, `/storage/kv/namespaces`, `/access/apps`, `/access/service_tokens`, and `GET /zones/{zone}/email/sending/subdomains`. Write permission is proven by the creates in step 3, each halting with `EMDASH_TOKEN_PERMISSION_MISSING` on Cloudflare code 10000.
   3. The sender domain is non-empty and is an enabled entry in `GET /zones/{zone}/email/sending/subdomains` for its zone.
   4. Every `worker_secret_envs` value is non-empty.
   5. The project-local wrangler equals `wrangler-emdash-version.txt`.
   6. The D1 count and the cron total are recorded in evidence. Workers Paid is a hard halt, so the free-account limits (five crons, 10 D1) can never bind.
3. Allocation: read the Worker tag of the existing workers.dev Worker from `GET /workers/scripts`. Run `wrangler d1 create`, `wrangler r2 bucket create` and `wrangler kv namespace create`. Each ID and the tag are read back and persisted to `worker.emdash.resources`. A rerun reuses persisted IDs after a read-back. (A,B,C)
4. Render `wrangler.jsonc`, run the project build script, then `assertEmdashDeployedConfig(projectRoot, EMDASH_REQUIRED_BINDINGS)`. Check that the compressed size from `wrangler deploy --dry-run --outdir <tmp>` is at most 10 MiB. The probe build reported 4087.16 KiB gzip (deploy-runtime S5). (A,B) Then run `wrangler deploy` with no `--config` from the project root, so wrangler follows the redirect. Next, `secretPut` for each secret env. Commit and push `wrangler.jsonc` with the existing `commitExactFiles`, `pushProductionBranch` and `verifyRemoteProductionCommit`.
5. Builds:
   1. Audit the triggers with `listWorkerTriggers`. The production trigger must deploy with `npx wrangler deploy`.
   2. Delete every other trigger (branch previews off, from 3a).
   3. `setTriggerBuildVariables(production, {SITE, BUN_VERSION})` sends one `PATCH /builds/triggers/{uuid}/environment_variables` with body `{"SITE": {"value": "<site>", "is_secret": false}, "BUN_VERSION": {"value": "<bun>", "is_secret": false}}`, the nested shape deploy-runtime S5 proved for `BUN_VERSION`. It then reads both back with `GET` on the same path. (A,B)
   4. Trigger and poll. Halt with `EMDASH_BUILD_FAILED` on failure.
6. Liveness: `checkLiveness` with a first-response budget of 120 s. Then `GET /_emdash/admin/setup` must not contain the siteUrl refusal. The signature is `runBringUp(handoffPath, {accessHeaders})`, with `accessHeaders` optional. (A,C) L8's launch script opens L5's gate and calls `runBringUp` in the same process, passing `accessHeaders(credentials)` from L5. Every liveness request sends them. They never enter the handoff JSON, evidence or logs. The `run-bring-up.ts` CLI never sets them.
7. Go-live with emdash re-renders with `site_url = https://<canonical_host>`, `routes`, and `workers_dev` from `workers_dev_post_go_live`, then commits, pushes and polls Builds. It reads `EMDASH_SITE_URL` back with `workerSettings`, halts with `EMDASH_SITE_URL_MISMATCH` on a difference, and records `emdash_site_url`. The existing DoH readiness stays. The static review-off proof is skipped, because the profile has no Lens.

### Wrangler version
`wrangler-emdash-version.txt` pins exactly `4.143.1`. Every fork probe ran wrangler 4.143.1 project-local (deploy-runtime S2 and S5, operations S2 and S4). The Taken asks for "exact wrangler 4.125.x run from the project". The 4.125 figure came from upstream's `^4.125.0` minimum (`slots/deploy-runtime-B.md`), and 4.143.1 meets that minimum. Pinning the tested release keeps the Taken's intent: one exact, tested version, run from the project. Preflight halts when the project-local `wrangler --version` differs from the pin. The static profile keeps `data/wrangler-version.txt` unchanged.

### Exclusions
- There is no Access app code here (L5).
- There is no OAuth app creation, setup claim, import or domain sign-in (L8).
- There is no kit `src/worker.ts` or `astro.config` change (L6).
- There is no backup, health or upgrade logic (L11 to L13).
- Static-profile behavior changes only in where wrangler comes from. The runner spawns the project-local wrangler (see `wrangler-runner.ts` above). The static kit's `.claude/skills/dev-build-astro/kit/pattern-package.json` has no `wrangler` today, so this leaf adds `"wrangler": "4.143.1"` (read from `wrangler-emdash-version.txt`) to its `devDependencies`. A test fails when the two differ. (A,B)
- There is no `loadAnalyticsHeaders` export. L7 makes it in `deploy-core.ts` as file overlap. (A,C)

### Dependencies
- Blocked by none.
- L6 `emdash-kit` provides the kit `src/worker.ts`, `cloudflareEmail` on binding `EMAIL`, and the exact `wrangler` devDependency equal to `wrangler-emdash-version.txt`. `data/wrangler-emdash-version.txt` is the only wrangler pin source. L6's `EMDASH_BASELINE.wrangler` must equal it, tested in L6. (A,C) L6 is blocked by this leaf, so this leaf's live fixture is a minimal EmDash starter project built for the test. (A,B)
