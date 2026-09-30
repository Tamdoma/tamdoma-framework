# Design: emdash-upgrade-route

## Binding decisions, verbatim

### operations
Operator 2026-09-29, verbatim: "1a | 2a - how will that happen. This needs to be done by an agent on demand or automatically? | 3a"
- 1a: the agency owns restore. D1 Time Travel is the everyday database restore. One daily agency fleet script over every registry EmDash site takes a `d1 export` and dated media copies to a backup bucket in a separate agency account, kept 30 days, never mirroring deletions. Each run records the Time Travel bookmark, code and lockfile version, and checks that every media reference resolves in the copy. Secrets, including the full encryption-key rotation list, live in the agency secret manager under registry env names. A restore drill runs before handoff and after each upgrade on a throwaway Worker, D1 and bucket, with scheduled tasks and email off. Foreclosed: 1b monthly, 1c JSON backups.
- 2a, with the operator's question answered: detection is automatic, the upgrade is on demand. The daily fleet script compares each site's pinned `emdash` with the latest release and flags security advisories to the agency inbox. The operator asks an agent to run the `dev-build-emdash` route `upgrade` in one client repo at a time, agency canary site first. Framework releases carry the kit pin through `admin-factory-update`, and the route bumps the client project's pin. Steps:
  1. Edit freeze: a temporary Access app on `/_emdash/admin*` and the write API paths (content, schema, media writes), with public media paths (`/_emdash/api/media/file/*`, `/_emdash/media/asset/*`) left open, allowing only the agency admin and the service token. Verify that an anonymous page and image load and that client admin is blocked.
  2. With the freeze holding, list scheduled publications due in the window. If any are due, pick another window. Clients can't add new ones while frozen.
  3. Recovery point: Time Travel bookmark plus `d1 export`.
  4. Bump `emdash` and `@emdash-cms/cloudflare` to the same exact version, operator checkpoint, push, wait for Builds, `emdash migrate --check` against the D1 database, smoke checks, operator checkpoint.
  5. Rollback while frozen: the Worker's previous version if compatible, else Time Travel to the bookmark. Remove the freeze app and confirm client login works. After that, fix forward only.
  Not automatic end to end, because forward-only migrations on client databases need a go/no-go. Foreclosed: 2b client upgrades, 2c automatic bumps.
- 3a: one agency inbox on each account's Cloudflare notifications. An hourly health run, separate from the daily backup, checks homepage, sitemap and admin login, latest Builds status, scheduled-task recency and errors, overdue publications, backup freshness, and D1, R2 and Images usage. The runner's own failure alert is watched separately, and alert delivery is tested before handoff. Foreclosed: 3b per-site uptime service, 3c client calls.

Operator 2026-09-29, verbatim: "I want to update on demand, no automatic scripts. We'll monitor for updates on the Internet."
- 2a revised: no automatic version detection. The agency watches EmDash releases and security notices itself and asks an agent to run the `upgrade` route when it decides to. The route steps stand.
- Operator 2026-09-29, verbatim: "Q1a". The daily backup run (1a) and the hourly health run (3a) stay automatic. Only update detection is removed.

Operator 2026-09-29, verbatim: "n4 - the backup account will be the same as the main account." and "n5 - we're not using anything"
- N5: `EMDASH_ENCRYPTION_KEY` is optional (core/src/config/secrets.ts:131) and only encrypts plugin settings of `type: "secret"` (docs secrets.mdx, "The encryption key"). This plan uses no such plugin: email is a binding, OAuth credentials are env. The key is not set, so no secret manager is needed. OAuth secrets live as Worker secrets plus the client repo `.env`, and a lost one is regenerated in GitHub. Revises 1a's secret manager line.
- N4: the backup bucket moves to the main paid account. Operator answer 2026-09-29, "n4 - lock" (A): an R2 bucket lock rule keeps each backup undeletable for 30 days, so a bad token or script can't wipe backups. Account suspension still reaches both.

Operator 2026-09-29, verbatim: "n4 - lock" and "n9 - this is per project, a variable"
- N4 lock: the backup bucket on the main account gets an R2 bucket lock rule with 30-day retention. Bucket lock create and a refused delete are probes.
- N9: the alert inbox is a per-project value in the project's deploy config, not one agency inbox. The hourly health run and the daily backup send their alerts to it. Cloudflare's own account notifications stay account-wide.

This leaf owns the 2a steps 1 to 5 as revised by 2a revised: on demand, no detection, one repo at a time, canary first, and the client project's pin bump. It owns the "after each upgrade" trigger of 1a's restore drill, which runs L11's drill. From N4 lock, the recovery-point export goes into the locked bucket. `admin-factory-update` carrying the kit pin stays as it is today. This leaf changes only the client project's pin. 3a belongs to L12 `emdash-health-run`, and the rest of 1a belongs to L11 `emdash-fleet-backup`.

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

Three parts apply here:
- The freeze allows the same two identities as the 1a gate: the agency admin email from n8, and one service token.
- Q1 no means clients are Editors, so blocking every non-agency identity at the admin path blocks client edits.
- The live runs use the probe identity.

The launch gate, OAuth, email and acceptance belong to L5 `emdash-access-gate` and L8 `emdash-launch`.

### deploy-runtime
Operator 2026-09-29, verbatim: "2a | 3a" and "1a (02)". Q1 was answered after the operator asked for the deploy skill's name (`dev-cf-workers-deploy`).
- 1a: `dev-cf-workers-deploy` gains `runtime: static|emdash` in the project deploy config. `static` is the default and is unchanged. `emdash` renders the Worker entry, bindings, cron, placement and `EMDASH_SITE_URL`, sets secrets from environment variables named in the accounts registry, replaces `main_absent` with an entry-file proof, and inspects `.wrangler/deploy/config.json` on every step. Pitfalls recorded in the merge also carry: exact wrangler 4.125.x run from the project, compressed size limit, five cron triggers per free account, Builds trigger audit, slow first response, 10 D1 per free account. The extension's deploy is a bringup rerun on the existing workers.dev Worker with `runtime: emdash`. It adds no new public deploy action (attach-point rebuttal B). Foreclosed: 1b separate EmDash deploy skill.
- 2a: moot under the revised attach point. Client review runs on the static site, so Lens never wraps EmDash pages. The extension turns the static review wrapper off before converting (attach-point B), and the kit's `src/worker.ts` has one variant.
- 3a: one permanent Worker, D1 and R2. Content is imported once, after client review. At go-live `EMDASH_SITE_URL` and Astro `site` change to the real domain, the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Evidence records the deployed `EMDASH_SITE_URL`. The OAuth callback list includes both addresses. Custom-domain attach keeps Worker variables. Rollback keeps D1 and R2 under an explicit recovery policy because a static rollback serves stale content (attach-point B). Branch previews are off or isolated. Foreclosed: 3b separate preview and production stacks.

Two parts apply here. From 1a: the exact wrangler run from the project and the slow first response. From 3a: "Rollback keeps D1 and R2 under an explicit recovery policy", which this leaf owns (A,C). This route's rollback never swaps D1 or R2. It reverts code only, and database recovery is the operator-run Time Travel step. The rest belongs to L4 `emdash-deploy-profile`.

### Probe rules (verbatim from DRAFTING cross-leaf rules)
- Backup and restore (operations Probes, Rules for L11 and L12): prove deletes by reading back, raw export stored, recovery reorders into one file (split with `sqlite3.complete_statement`, PRAGMA, CREATE TABLE, INSERT, then indexes and triggers) into a fresh isolated D1, passes only when the re-export's sorted statements equal the backup's. No script runs `d1 time-travel restore`, which auto-answers yes non-interactively. Restore is an operator-run step.
- Deploy (deploy-runtime Probes, Rules for L4): token needs Workers KV Storage Edit, deployer creates the SESSION namespace and pins its ID, `EMDASH_SITE_URL` set to workers.dev before setup, Builds build variable `BUN_VERSION` matches the lockfile's Bun, wrangler's `d1 export` output holds a presigned URL and is never logged raw.
- Go-live (Rules for L8): add the domain callback URI to the OAuth app before switching `EMDASH_SITE_URL`, sign in once on the domain, workers.dev returns 404 once routes are set (or set `workers_dev: true`), resolve new domains through DoH or `curl --resolve`, never poll before the deploy that creates the domain.
- Evidence of publish uses `updated_at` or the revision row, not `published_at`.

### operations Probes rule, verbatim
- S3 Time Travel: "Pitfall: wrangler's "OK to proceed (y/N)" prompt falls back to **yes** non-interactively. Rule for L11 and L12: no script runs `time-travel restore` automatically. Restore is an operator-run step with the bookmark and undo bookmark recorded."

This route follows it too: `rollback` prints the Time Travel command and records the operator's undo bookmark, and never runs it.

How each applies:
- The recovery-point export is stored raw. No script runs `time-travel restore`, and the Time Travel path is operator-run with the bookmark and undo bookmark recorded. Freeze deletions are proven by L5's read-back.
- From the Deploy rule: the export output is discarded through L4's `exportToFile`, and `BUN_VERSION` is re-set when the bump changes the lockfile's Bun.
- From the Go-live rule: the freeze covers the domain host only. A 404 workers.dev needs no gate. A served workers.dev is refused through `emdash-access-gate`'s `ACCESS_FREEZE_WORKERS_DEV_ENABLED` halt, since a path-scoped app on workers.dev is unproven (editor-access S5).
- The scheduled check judges items by `status` and `scheduledAt`, not `published_at`.

## Excluded binding decisions
- media: Images Paid and image rendering are unchanged by an upgrade. The freeze keeps the public media paths open (operations 2a step 1).
- landing-fleet: Workers Paid is L4's preflight. One site per client means one upgrade run per client repo.
- runtime-shape: the extension position and cache are unchanged. Cache purge after upgrade is not in the operations Taken.
- admin-branding, content-authority, content-model, landing-hub, landing-multi-offer, scope, seo-surfaces, verification: none of them sets upgrade behavior.
- Probe rules not applying: Email (L8), Cache, Seed options, Setup seed, Import, `$media`, PUT round-trip (L6, L7).

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

How each rule applies here:
- Never mock auth: the freeze is a real Access app. The checks use real anonymous and real service-token requests, and the scheduled list uses the real `EMDASH_TOKEN`.
- Server-side authorization on every non-public path: during the freeze, Access blocks every non-public EmDash path at Cloudflare's edge. EmDash's own authorization stays behind it.
- State changes as real backend mutations: the version bump is a real commit and Builds deploy. The recovery point is a real export read back from the bucket. Rollback is a real revert deploy.
- No hardcoded secrets: tokens come from env. The freeze credentials exist only in the `run` process memory and are never written or printed. (A,B,C)
- No vanity tests: the unit tests cover the freeze plan, the due-window logic, the version refusal and step ordering. Each of these is cheap to get wrong and costly live.
- Negative and edge cases: an item due inside the window, a published item with a pending schedule, mismatched versions, a range specifier, a missing canary record, a decision for a step not awaited, a no-op bump, a bump that changed nothing, a halt before `push` closed by `unfreeze`, and a rollback. (A,B)
- End-to-end flow: the freeze is a user-visible browser flow (a visitor loads pages and images while the admin is blocked). The freeze check uses Playwright with headless Chromium, trace on and no video. It is added to the client repo's dev dependencies by this leaf if absent, and the trace path is recorded. The other steps are non-browser real invocations.
- Cheapest sufficient test: the plans and window logic are unit tests. Access behavior, Builds, `migrate --check` and the revert deploy are live, because only Cloudflare and EmDash prove them.
- Chain triggers: this leaf consumes L5's recorded path-freeze `check` record, (A,B,C) L11's recorded run record, and L4's rendered config, and replays them in unit tests. The live runs re-record the scheduled-list and manifest responses with date and capture command.
- Slow or live-run fixes: they follow the standing rule. A fix to L5 or L11 code gets a fail-first test in that leaf's tests.
- Writer and checker share one rule: `freezePlan()` is the single source for the paths passed to L5's `pathFreezePlan`, so `openGate`, `proveGate` and the Playwright check test the same paths. (A,C)
- Agent-owned work: the two go/no-go checkpoints and the Time Travel restore are operator decisions inside the route, by the binding decision. The agent relays each checkpoint and records the answer with `decide`. (A,B,C) They are not human prerequisites, and every other step is agent work.
- Secrets in the consumer repo `.env`: everything is read from the client repo `.env`. There is no credentials file. (A,B,C)

## Leaf architecture

### Owned surfaces (under `.claude/skills/dev-build-emdash/`, created by L7)
- `SKILL.md`: add `upgrade: [upgrade]` to `routes`. Add route inputs:
  - `target_version` (exact semver)
  - `window_minutes` (default 120)
  - `canary` (boolean, default false)
  - `registry_path` (default `.spec/shared/infrastructure/deploy-accounts.yaml`)
- `subroutines/upgrade.md`: starts `run` in the background, relays each checkpoint to the operator, records the answer with `decide`, and runs `unfreeze` after any halt that left the freeze open. It gives the Bash command for each. (A,B,C)
- `scripts/run-upgrade.ts`, with four subcommands. Common flags: `--project-path <p> --workspace <ws>`. (A,B,C)
  - `run [--target-version <v>] [--window-minutes <n>] [--canary]`: one process from freeze through rollback. It holds L5's `credentials` in memory and never writes them. It halts on a failure before `push`, leaving the freeze recorded open for `unfreeze`. From `push` on, failures are recorded and the run goes on to the checkpoint. Its steps:
    - `freeze`:
      1. Call `openGate(client, pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig), recordPath)` from L5's `access-gate.ts`. `host` is the one canonical host from the deploy config. `allowPaths` and `bypassPaths` come from `freezePlan(config)`. `adminEmail` is read through the registry `emdash.admin_email_env`. `projectConfig` is the parsed deploy config, so a served workers.dev halts with `ACCESS_FREEZE_WORKERS_DEV_ENABLED`. `recordPath` is L5's `<dirname(deploy_config_path)>/access-gate.json`. A crashed freeze or an open launch gate blocks the next open with `ACCESS_GATE_ALREADY_OPEN`. (A,C) Access path destinations cover their sub-paths, and the more specific bypass app wins for media files (editor-access Probes, S5). (A,B,C)
      2. Call `proveGate(record, credentials)`.
      3. Run `scripts/freeze-check.spec.ts` with Playwright. It loads `/` anonymously and fails on any response of 400 or more, or any redirect to `*.cloudflareaccess.com`. It fails on any `<img>` with `naturalWidth` 0. It also fails unless an anonymous `/_emdash/admin` lands on Access.
    - `scheduled-check`:
      1. `GET /_emdash/api/manifest` to list the collections.
      2. For each collection, `GET /_emdash/api/content/{collection}?status=scheduled`, and `status=published` filtered to `scheduledAt` set. The requests send `accessHeaders(credentials)` and `Authorization: Bearer $EMDASH_TOKEN`, and walk the cursor pages with an explicit limit. (A,B,C)
      3. Halt with `UPGRADE_SCHEDULED_DUE` when any `scheduledAt` falls in `[now, now + window]`, or is already past.
    - `recovery-point`:
      1. `wrangler d1 time-travel info <db>`.
      2. `exportToFile(["d1", "export", <db>, "--remote", "--output", <tmp>/d1.sql], <tmp>/d1.sql)`. (A,B)
      3. L11's `uploadBackupObject` to `sites/<worker>/upgrade-<ts>/d1.sql`.
      4. `GET /workers/scripts/{name}/deployments` for the active version.
      5. Save the manifest collection list.
    - `bump`: refuses unless both packages get the same exact `target_version`. It records `pre_bump_head`. When the target equals the current pair, it records `bump: "none"`, makes no commit, and the run skips `push` and `rollback` and runs only the `migrate --check` and smoke steps. Otherwise it writes `package.json`, runs `bun install`, and uses `commitExactFiles` with `package.json` and `bun.lock`. When `commitExactFiles` returns `pre_bump_head` (`repo-provision.ts:195-197` returns the existing `HEAD` when no declared file changed), it halts with `UPGRADE_BUMP_NO_CHANGE`. Otherwise it records the new SHA as `bump_commit`. When the lockfile's Bun changes, it updates `worker.emdash.bun_version` and calls L4's `setTriggerBuildVariables`. (A,B)
    - Checkpoint `bump`: the record gets `awaiting: "bump"`, and the process polls for the decision every 30 s for up to 12 hours. The L5 token lasts 24 h. On no-go it drops the unpushed bump commit with `git reset --keep <pre_bump_head>` only when `HEAD` still equals `bump_commit`, then closes the freeze. `--keep` refuses rather than discard other local changes. A timeout exits with `UPGRADE_DECISION_TIMEOUT` and leaves the freeze open. (A,B,C)
    - `push`:
      1. `pushProductionBranch`, `verifyRemoteProductionCommit`, and the Builds wait that `runReviewDeploy` uses.
      2. `emdash migrate --status --json --from-config --d1 <db_id>`, recorded. The account comes from `CLOUDFLARE_ACCOUNT_ID` in env. There is no `--account-id` flag, and `--d1` needs `--from-config` (operations Probes, S5).
      3. `GET /` with a 120 s first-response budget.
      4. `emdash migrate --check --json --from-config --d1 <db_id>`, which passes only with exit 0, `pending` 0 and `unknownApplied` 0. It runs from `node_modules/.bin/emdash` with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in env.
      5. Smoke:
         - `checkLiveness` and `verifyDeployedSitemap`
         - a service-token `GET /_emdash/admin`, which must return 302 to `/_emdash/admin/login`
         - the manifest collections, which must equal the recovery-point list
         - the Playwright freeze check again
    - Checkpoint `push`: the same wait as checkpoint `bump`, with every `push` result in the record. (A,B)
    - Go:
      1. Run L11's `backup-site.ts --workspace <ws>` while still frozen and record its run ID.
      2. Halt with `UPGRADE_DRILL_COMMIT_MISMATCH` unless that manifest's `deployed_commit` equals `bump_commit`. A no-op run compares it with `pre_bump_head` instead. (A,B)
      3. Close the freeze with `closeGate(client, record, recordPath)`, then the login checks of `unfreeze`.
      4. Run `bun .claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts --workspace <ws> --run-id <run_id>` with `cwd` set to the client repo, and record its evidence path. (A,B)
    - No-go (`rollback`): refuses unless `bump_commit` is set and differs from `pre_bump_head`. Then `git revert --no-edit <bump_commit>`, the push path without `migrate --check`, and smoke. It records `db_restore: "not_run"`, the bookmark, and the operator-facing Time Travel instructions (printed, never run). Then it closes the freeze the same way as Go step 3. (A,B)
  - `decide --step bump|push --decision go|no-go`: writes the operator's decision into the upgrade record. It refuses unless the record is waiting on that step. It needs no credentials. (A,B,C)
  - `record-db-restore --undo-bookmark <b>`: records an operator-run restore.
  - `unfreeze`: the only step outside `run`. It reads `access-gate.json` (A,C), calls L5's `closeGate(client, record, recordPath)`, and then checks that anonymous `GET /_emdash/admin` returns 302 to `/_emdash/admin/login` and `GET /_emdash/admin/login` returns 200. It is valid for any open freeze record, whatever step halted. (A,B,C)
- `scripts/libraries/upgrade-plan.ts`: the pure `freezePlan(config): {host, allowPaths, bypassPaths}`, `dueScheduled(items, now, window)` and `assertExactPair(pkg)`, plus the checkpoint state that `decide` checks. (A,C)
- The upgrade record: `.spec/workspaces/<ws>/infrastructure/upgrade-<target_version>-<ts>.json` in the client repo, plus `_runner/upgrades/<target_version>/<worker>.json` in the account backup bucket. A canary run writes `_runner/upgrades/<target_version>/canary.json`. A non-canary run reads it and halts with `UPGRADE_CANARY_MISSING` unless it shows success.
- `test/upgrade.test.ts` and `test/fixtures/upgrade/`.
- `package.json`: `skills:typecheck` gains `run-upgrade.ts`, `libraries/upgrade-plan.ts` and `test/upgrade.test.ts`. (A,C)

### Freeze path scope (interpretation, stated)
The Taken names `/_emdash/admin*` plus "the write API paths (content, schema, media writes)". Access matches paths, not HTTP methods. EmDash's write routes also include menus, sections, widget areas, settings, redirects and `admin/*`, all under `/_emdash/api/`. So the freeze gates the path destination `<host>/_emdash/api`, and a more specific bypass app keeps `<host>/_emdash/api/media/file` public. editor-access Probes, S5 proved this shape on the domain host: anonymous `/` and media 200, admin and API 302 to Access, service-token admin 302 to EmDash login. `/_emdash/media/asset/*` is outside both. The Playwright check fails the freeze if any public page request is blocked. If the kit ever adds a public client-side call under `/_emdash/api/`, the check fails the freeze, and that path gets its own bypass.

### Rollback (interpretation, stated)
"The Worker's previous version" is served by reverting the bump commit and letting Builds deploy it. The live Worker then matches the repo, and the next push cannot bring the upgrade back. Taking this path avoids an unproven version-rollback API. Time Travel stays operator-run.

### Exclusions
- There is no automatic version detection (2a revised).
- There is no change to `admin-factory-update`.
- There is no health or backup scheduling (L11, L12).
- There is no Time Travel restore command.

### Dependencies
- Blocked by `emdash-deploy-profile` (L4): the project runner with `exportToFile`, `setTriggerBuildVariables`, `worker.emdash` IDs, and a site deployed by bring_up for the live runs.
- Blocked by `emdash-access-gate` (L5): `pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig)`, `openGate(client, plan, recordPath)`, `proveGate(record, credentials)`, `closeGate(client, record, recordPath)` and `accessHeaders(credentials)`, whose path-scoped behavior L5 proves live. (A,B,C)
- Blocked by `emdash-launch` (L8): the live criteria use L8's launch as the initialized-site fixture, with setup claimed, media imported and the `admin`-scoped `EMDASH_TOKEN`. (A,B,C)
- The fixture adds one stage between L7's `convert` and L8's `launch`. It pins the older exact `emdash` and `@emdash-cms/cloudflare` pair in `package.json` and reinstalls, because `convert` writes the kit pin. L8's pin check accepts any exact equal pair. L7 is unchanged. (A,B)
- Blocked by `emdash-conversion` (L7): the `upgrade` route is declared in L7's `dev-build-emdash/SKILL.md` `routes:` and uses L7's inputs contract (`project_path`, `workspace`, `deploy_config_path`). `inject-context.ts` fails on an undeclared route, and `subroutines/` without `routes`. Writing the route first would make this leaf invent the skill's frontmatter, inputs and folder layout that L7 owns. L7's design already accepts that this leaf adds `upgrade` to `routes`.
- Blocked by `emdash-fleet-backup` (L11): the recovery point is written with L11's `uploadBackupObject` into the locked bucket that L11's `setup` creates. The go path takes a post-upgrade backup with L11's `backup-site.ts` and runs L11's `restore-drill --run-id` on it, which is the operations 1a "after each upgrade" drill. Without L11, criteria 2 and 4 cannot pass. (A,B)
