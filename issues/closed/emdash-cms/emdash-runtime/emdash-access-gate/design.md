# Design: emdash-access-gate

## Binding decisions, verbatim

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

This leaf owns three parts of 1a: the Access calls in `cf-rest.ts`, "created and read back", and the anonymous-redirect proofs and deletion. It also owns the admin email source from n8, and uses the probe identity for its live runs. These parts belong to L8 `emdash-launch`:
- the ordering "before the EmDash deploy" and the setup claim
- `EMDASH_HEADERS` import and `SETUP_COMPLETE`
- 2a, 3a, Q1 and 4a

The Access-permission preflight belongs to L4 `emdash-deploy-profile`.

### operations (2a freeze step)
Operator 2026-09-29, verbatim: "1a | 2a - how will that happen. This needs to be done by an agent on demand or automatically? | 3a"
- 2a, with the operator's question answered: detection is automatic, the upgrade is on demand. The daily fleet script compares each site's pinned `emdash` with the latest release and flags security advisories to the agency inbox. The operator asks an agent to run the `dev-build-emdash` route `upgrade` in one client repo at a time, agency canary site first. Framework releases carry the kit pin through `admin-factory-update`, and the route bumps the client project's pin. Steps:
  1. Edit freeze: a temporary Access app on `/_emdash/admin*` and the write API paths (content, schema, media writes), with public media paths (`/_emdash/api/media/file/*`, `/_emdash/media/asset/*`) left open, allowing only the agency admin and the service token. Verify that an anonymous page and image load and that client admin is blocked.
  2. With the freeze holding, list scheduled publications due in the window. If any are due, pick another window. Clients can't add new ones while frozen.
  3. Recovery point: Time Travel bookmark plus `d1 export`.
  4. Bump `emdash` and `@emdash-cms/cloudflare` to the same exact version, operator checkpoint, push, wait for Builds, `emdash migrate --check` against the D1 database, smoke checks, operator checkpoint.
  5. Rollback while frozen: the Worker's previous version if compatible, else Time Travel to the bookmark. Remove the freeze app and confirm client login works. After that, fix forward only.
  Not automatic end to end, because forward-only migrations on client databases need a go/no-go. Foreclosed: 2b client upgrades, 2c automatic bumps.

Operator 2026-09-29, verbatim: "I want to update on demand, no automatic scripts. We'll monitor for updates on the Internet."
- 2a revised: no automatic version detection. The agency watches EmDash releases and security notices itself and asks an agent to run the `upgrade` route when it decides to. The route steps stand.

This leaf owns the Access mechanics of step 1: path-scoped allow apps, public media paths left open by a bypass app, and an allow list of the agency admin plus the service token. It proves these on a placeholder Worker. These belong to L13 `emdash-upgrade-route`: the choice of which paths to freeze, the check on a real EmDash site, and steps 2 to 5.

### Probe rules, verbatim from the forks
editor-access Probes:
- S2 Access gate: "`POST /access/apps` `{type: "self_hosted", destinations: [{type: "worker", worker_id}], policies: [allow email from `TAMDOMA_EMDASH_ADMIN_EMAIL`, non_identity service token]}`: created, destinations and both policies read back. The Worker must exist first, because the destination needs its script tag."
- S5 Path-scoped Access freeze: "created self-hosted apps with public destinations `<host>/_emdash/admin` and `<host>/_emdash/api` (policies allow agency email plus `non_identity` service token), a more specific app on `<host>/_emdash/api/media/file` with a `bypass` policy `include: [{everyone: {}}]`, and a workers.dev path app." Results: "Anonymous: `/` 200, `/_emdash/admin` 302 to `tamdoma.cloudflareaccess.com`, `GET /_emdash/api/manifest` 302, `POST /_emdash/api/content/pages` 302, media file 200 (bypass). Service token: `/_emdash/admin` 302 to `/_emdash/admin/login` (reaches EmDash), manifest without a bearer 401 (EmDash auth). The workers.dev path app is inconclusive because workers.dev already returns 404 once the domain route exists, so it is not needed."
- S6 Agent-only launch through the gate: "the browser context sent the service token as `extraHTTPHeaders`". And: "Rule for L8: the agency admin's setup claim is agent-owned: gate, headless browser with the service token and a virtual passkey, setup, passkey sign-in, token creation."

verification Probes:
- S5 Agent-run gated import and gate close: "launch service token as `EMDASH_HEADERS`". And: "Gate close: `DELETE /access/apps/{id}` 202, `DELETE /access/service_tokens/{id}` 200, list read-back 0 matches. After 20 s, anonymous `POST /_emdash/api/setup/admin` 400 `SETUP_COMPLETE`, `GET /_emdash/admin` 302 to `/_emdash/admin/login`, `GET /` 200."

operations Probes:
- S2 bucket lock: "Rule: backup and cleanup scripts prove state by reading it back, never by the delete command's output."

How this leaf applies them:
- Worker-gate bodies copy S2 and S6. Path-freeze bodies copy S5: public destinations are bare path prefixes (`<host>/_emdash/admin`, `<host>/_emdash/api`), and the bypass is a separate, more specific app on `<host>/_emdash/api/media/file`.
- A proof counts a gated path only when the anonymous response is a 302 whose `Location` host ends in `.cloudflareaccess.com`. A service-token path passes when the response is anything other than that redirect, because EmDash's own answer (302 to `/_emdash/admin/login`, or 401 without a bearer) proves the request got through Access.
- The freeze covers the canonical host only. S5 found workers.dev path apps unneeded because workers.dev returns 404 once the domain route exists. When the project keeps workers.dev enabled after go-live, a path freeze would leave it open, so the plan halts with `ACCESS_FREEZE_WORKERS_DEV_ENABLED`.
- `EMDASH_HEADERS` is the newline-joined `CF-Access-Client-Id: <id>` and `CF-Access-Client-Secret: <secret>`, the value the S5 import used.
- Close waits for the Access change to reach the edge before the caller's anonymous checks. S5 checked after 20 s. `closeGate` itself proves only the list read-back. The caller's `SETUP_COMPLETE` check is L8's.

## Excluded binding decisions
- deploy-runtime: the runtime profile, bindings and site URL are L4. This leaf deploys only a placeholder Worker for its own proof.
- media: Images Paid and image handling set no Access behavior.
- landing-fleet: Workers Paid is checked by L4 preflight.
- runtime-shape: the extension position and cache are L6 and L8.
- operations (1a, 3a, N4, N5, N9, Q1a): backup and health are L11 and L12.
- admin-branding, content-authority, content-model, landing-hub, landing-multi-offer, scope, seo-surfaces, verification: none of them sets Access behavior.
- Probe rules not applying: deploy-runtime Rules for L4, editor-access S7 email and invites (L8), Cache, Seed options, Setup seed, Import, `$media`, PUT round-trip (L6, L7), Backup and restore beyond read-back (L11, L12), Evidence of publish (L8, L9), deploy-runtime S4 go-live rules (L4, L8).

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

How each rule applies here:
- Never mock auth: the live runs create real Access apps and real service tokens, and prove them with real anonymous and token requests. Unit tests fake the HTTP client only to shape bodies and halts.
- Server-side authorization on every non-public path: this leaf is that authorization for the launch window and the freeze. `prove` checks every gated path anonymously.
- State changes as real backend mutations: create, read back and list read-back after delete. Delete status codes never count alone.
- No hardcoded secrets: the admin email comes from env. The token's client ID and secret stay in memory in the process that opened the gate and are never written, printed, logged or recorded.
- No vanity tests: tests cover request shapes and halt paths that a live run cannot cheaply force (a read-back mismatch, a delete that lies).
- Negative and edge cases: a read-back mismatch, a delete not proven, a second open while a gate is open, a freeze with workers.dev kept enabled, an empty admin email, and a secret leaking into the record or logs.
- End-to-end flow: the gate is a non-browser flow. Criteria 2 and 3 are real requests, and the gate record is the artifact.
- Cheapest sufficient test: bodies and halts are unit tests. Access behavior (redirects, path precedence, bypass) is only provable live.
- Chain triggers: L8 and L13 consume the library and the gate record. This leaf records one real path-freeze `check` record as a fixture, with date and capture command, for L13's tests to replay.
- Slow or live-run fixes: they follow the standing rule, with a fail-first test in the owning code.
- Writer and checker share one rule: `openGate` and `proveGate` read the same `GatePlan` value (allowed paths, bypass paths, public probes), so the checker tests exactly what the writer created.
- Agent-owned work: opening Zero Trust once is the only human-only prerequisite, recorded before the leaf opens.
- Secrets in the consumer repo `.env`: the gate credentials are never stored. They exist only in the opening process. No vault.

## Leaf architecture

### Owned surfaces
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`: `CfRestClient` gains these calls:
  - `createAccessServiceToken(name, duration): Promise<AccessServiceTokenCreated>`, which returns `id`, `client_id` and `client_secret`
  - `listAccessServiceTokens()` and `deleteAccessServiceToken(id)`
  - `createAccessApp(input: AccessAppInput)`, `getAccessApp(id)`, `listAccessApps()` and `deleteAccessApp(id)`

  The types:
  - `AccessAppInput = {name, destinations: AccessDestination[], policies: AccessInlinePolicy[], session_duration}`
  - `AccessDestination = {type: "worker", worker_id} | {type: "public", uri}`
  - `AccessInlinePolicy = {name, decision: "allow", include: [{email: {email}}]} | {name, decision: "non_identity", include: [{service_token: {token_id}}]} | {name, decision: "bypass", include: [{everyone: {}}]}`

  All calls go through the existing `request<T>` with the halt codes below.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (new), with pure plan builders and effectful steps:
  - `workerGatePlan(workerTag, adminEmail): GatePlan`
  - `pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig): GatePlan`, which halts with `ACCESS_FREEZE_WORKERS_DEV_ENABLED` for `workers_dev_post_go_live: keep_enabled`
  - `openGate(client, plan, recordPath): Promise<{record: GateRecord, credentials: AccessCredentials}>`
  - `proveGate(record, credentials): Promise<GateProof>`
  - `closeGate(client, record, recordPath): Promise<GateClosure>`
  - `accessHeaders(credentials): Record<string, string>` and `emdashHeadersValue(credentials): string`
  - `AccessCredentials = {clientId: string, clientSecret: string}`. It is returned only from `openGate`, has a `toJSON` and inspect override that returns `"[redacted]"`, and appears in no record.
  - `GateRecord` holds the app IDs, token ID, plan, `created_at`, proofs and `closed_at`.
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` (new CLI):
  - `check --plan worker|paths --admin-email-env <NAME>`: opens, proves and closes in one process. For `paths` it takes repeated `--allow <path>` and `--bypass <path>` on the canonical host. It reads the admin email from the named env and halts on an empty value before any call. (A,C)
  - `close`: reads the gate record and closes it.
  - Common flags: `--project-root`, `--project-config` and `--registry`. `--registry` resolves only the account ID and token through the existing `resolveAccount`. (A,C)
  - The gate record is written at `<dirname(project-config)>/access-gate.json`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`: adds these codes:
  - `ACCESS_CREATE_FAILED`, `ACCESS_READBACK_MISMATCH`, `ACCESS_PROOF_FAILED`, `ACCESS_DELETE_UNPROVEN`
  - `ACCESS_GATE_ALREADY_OPEN`, `ACCESS_FREEZE_WORKERS_DEV_ENABLED`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`: a short "Access gate" section naming the library, the CLI and the halt codes. There is no new deploy action or route.
- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` (new) and `test/fixtures/access-gate/` (the recorded live `check` record).
- `package.json`: `skills:typecheck` gains `access-gate.ts`, `run-access-gate.ts` and `access-gate.test.ts`. (A,C)

### Rules inside the leaf
- `openGate` writes the record (without `closed_at`) right after the first create, and updates it after each create. A crash therefore leaves every created ID recorded for `close`.
- `openGate` refuses with `ACCESS_GATE_ALREADY_OPEN` when a gate record without `closed_at` exists, so a second gate never orphans the first.
- The token duration is `24h` for both uses, the proven value.
- `closeGate` deletes the apps first, then the token. It then lists both and requires zero matches by ID.
- Credentials never outlive the process that opened the gate. Every gated step runs in that process. A later process may only call `closeGate` with the record. There is no credentials file. (A,B,C)

### Exclusions
- There is no setup claim, import or `SETUP_COMPLETE` check (L8).
- There is no choice of freeze window, scheduled-publication check or EmDash-specific smoke (L13).
- There is no preflight permission check (L4).

### Dependencies
- Blocked by L4 `emdash-deploy-profile`. The placeholder Worker for the live proof is deployed with L4's `createWranglerRunner(account, dryRun, projectRoot)`, which spawns the project-local wrangler (deploy-runtime S9 proves this form). The shared `cf-rest.ts`, `halt-codes.ts` and `package.json` `skills:typecheck` line are file overlap only. The admin email env name comes from the CLI flag, not from L4's registry `emdash` block. (A,B,C)
- The placeholder Worker for the live proof is a one-file module in a throwaway project folder whose `node_modules/.bin/wrangler` is the pinned 4.143.1. (A,B)
