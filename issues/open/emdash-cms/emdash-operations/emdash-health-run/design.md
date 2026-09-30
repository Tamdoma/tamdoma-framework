# Design: emdash-health-run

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

This leaf owns these parts:
- 3a whole: the hourly run, every listed check, the separate runner watch, and the alert-delivery test
- Q1a: the health run stays automatic
- N9: alerts go to the per-project inbox, and account notifications stay account-wide

3a's "one agency inbox on each account's Cloudflare notifications" is not a check in this leaf. The policy read returns 403 with the deploy token, and the operations S5 rule drops it without a notifications-read permission. Account notifications stay an operator dashboard setting, and N9 keeps them account-wide. 1a, N4 and N5 belong to L11 `emdash-fleet-backup`. This leaf reads L11's run record and delivers L11's alerts. 2a belongs to L13 `emdash-upgrade-route`, and 2a revised removes version checks from this run.

### deploy-runtime
Operator 2026-09-29, verbatim: "2a | 3a" and "1a (02)". Q1 was answered after the operator asked for the deploy skill's name (`dev-cf-workers-deploy`).
- 1a: `dev-cf-workers-deploy` gains `runtime: static|emdash` in the project deploy config. `static` is the default and is unchanged. `emdash` renders the Worker entry, bindings, cron, placement and `EMDASH_SITE_URL`, sets secrets from environment variables named in the accounts registry, replaces `main_absent` with an entry-file proof, and inspects `.wrangler/deploy/config.json` on every step. Pitfalls recorded in the merge also carry: exact wrangler 4.125.x run from the project, compressed size limit, five cron triggers per free account, Builds trigger audit, slow first response, 10 D1 per free account. The extension's deploy is a bringup rerun on the existing workers.dev Worker with `runtime: emdash`. It adds no new public deploy action (attach-point rebuttal B). Foreclosed: 1b separate EmDash deploy skill.
- 2a: moot under the revised attach point. Client review runs on the static site, so Lens never wraps EmDash pages. The extension turns the static review wrapper off before converting (attach-point B), and the kit's `src/worker.ts` has one variant.
- 3a: one permanent Worker, D1 and R2. Content is imported once, after client review. At go-live `EMDASH_SITE_URL` and Astro `site` change to the real domain, the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Evidence records the deployed `EMDASH_SITE_URL`. The OAuth callback list includes both addresses. Custom-domain attach keeps Worker variables. Rollback keeps D1 and R2 under an explicit recovery policy because a static rollback serves stale content (attach-point B). Branch previews are off or isolated. Foreclosed: 3b separate preview and production stacks.

Four parts apply here:
- The health run uses the project-local wrangler (1a).
- Its liveness timeout allows the slow first response (1a pitfall).
- It checks against `worker.emdash.site_url`, the address L4 switches at go-live (3a).
- The watch Worker is its own Worker with its own cron. It is not part of the site Worker, so the free-plan cron pitfall is covered by the Workers Paid requirement.

The rest belongs to L4 `emdash-deploy-profile`.

### media
Taken, operator 2026-09-29, verbatim: "q1 - pay.", after A clarified that resizing covers every content image in EmDash, including imported ones, from launch.
- 1a, 2a, 3a as recorded under Partial answer.
- Q1 pay: Cloudflare Images Paid is turned on for every account that hosts EmDash sites. This is a human-only prerequisite owned by the operator, once per account, and the bringup preflight checks it before the EmDash deploy. Foreclosed: free plan with monitoring.

Partial answer, operator 2026-09-29, verbatim: "1a | 2a | 3a - But this is only for the images that are added through M dash, am I correct? We are already optimizing images inside of the framework as a part of the build. | 3a"
- 1a: images in exported `src/data` fields (hero, block, gallery, OG) go to EmDash media through `$media`, with bytes unchanged. Icons, SVG backgrounds, patterns and component-only images stay site files. Every block image gets a sibling alt field prefilled from `src/data`, and media rows carry alt as the picker default. Logo and favicon stay site files rendered by the kit, and the Logo and Favicon settings stay empty, because EmDash serves SVG only as a download (media/image-endpoint.ts:59-70). This revises content-model 2a. Foreclosed: 1b everything in EmDash, 1c logo in settings.
- 2a: EmDash `Image` with the `IMAGES` binding, dimensions, `sizes`, hero priority and lazy loading. A kit middleware rule sets `public, max-age=3600` on image responses, with no `stale-while-revalidate`. The comparison proves original digests, alt, rendered dimensions, crop and a per-image size budget. Foreclosed: 2b purge on replace, 2c pre-made sizes or originals.
- 3a: no special large-site path. The limit is per file, and conversion fails any image over 20 MB before seeding. Foreclosed: 3b raised `maxUploadSize`, 3c direct R2 copy.
- Q1 (Images Paid or free) held: the operator asked whether resizing covers only images added through EmDash.

Q1 pay ("Foreclosed: free plan with monitoring") means Images usage is recorded for cost, not guarded against a free quota. The rest belongs to L4, L6 and L7.

### Probe rules (verbatim from DRAFTING cross-leaf rules)
- Backup and restore (operations Probes, Rules for L11 and L12): prove deletes by reading back, raw export stored, recovery reorders into one file (split with `sqlite3.complete_statement`, PRAGMA, CREATE TABLE, INSERT, then indexes and triggers) into a fresh isolated D1, passes only when the re-export's sorted statements equal the backup's. No script runs `d1 time-travel restore`, which auto-answers yes non-interactively. Restore is an operator-run step.
- Evidence of publish uses `updated_at` or the revision row, not `published_at`.

### operations Probes rules, verbatim
- S2: "Rule: backup and cleanup scripts prove state by reading it back, never by the delete command's output."
- S3 Time Travel: "Pitfall: wrangler's "OK to proceed (y/N)" prompt falls back to **yes** non-interactively. Rule for L11 and L12: no script runs `time-travel restore` automatically. Restore is an operator-run step with the bookmark and undo bookmark recorded."
- S5: "Rule for L11 and L12: the notification-policy read needs a notifications-read permission on the token, or it is dropped. Worker health comes from GraphQL. `loginctl enable-linger <user>` is a human-only prerequisite, recorded before L11 and L12 open."
- S6: "Rule for L12: the alert `from` carries both `name` and `email`, and the watch records the returned messageId as its send evidence."
- S7: "Rule for L11 and L12: `OnCalendar` is in the machine's local time zone, so the design states the zone or writes an explicit `UTC` suffix. Read-back uses `list-timers <timer>` and the service's `Result` and `ExecMainStatus`." (A,B,C)

### deploy-runtime Probes rule, verbatim
- S5: "Rule for L4: the paid-plan check cannot use `GET /subscriptions` with the build token. It either needs a billing-read permission added to the token, or it stays a recorded human-only prerequisite. L12 reads Worker health through GraphQL `workersInvocationsAdaptive`, not the observability query. The sender check reads `GET /zones/{zone}/email/sending/subdomains` on the sender domain's zone. `runtime: emdash` always declares `send_email: [{name: "EMAIL"}]` when the kit configures `cloudflareEmail`."

How they apply: Worker errors come from GraphQL, and no observability or notification-policy call is made. From S7, the health timer is `OnCalendar=hourly UTC`, and the install reads back `list-timers`, `Result` and `ExecMainStatus`. (A,B,C) `schedule-install` checks linger through L11's `FLEET_LINGER_OFF` refusal and never enables it. Each send passes `from: {name, email}` and records the messageId. The rest of the deploy-runtime S5 rule belongs to L4.

From the first DRAFTING rule, the watch Worker proves each delivered alert's removal from `_alerts/` by a read-back. No health script runs `d1 time-travel restore`, and the L11 scan test covers this skill's new scripts too. The rest of that rule belongs to L11. For the second rule: the overdue check judges a scheduled item by its `status` and `scheduledAt`, and never by `published_at`.

## Excluded binding decisions
- editor-access: Access, OAuth, roles and invites set no health behavior. The watch Worker uses the agency sender domain named in 3a revised only as an env value, which L4 owns.
- landing-fleet: one site per client is already the fleet unit. Workers Paid is L4's preflight.
- runtime-shape: the extension position and cache set no health behavior. The homepage check reads the cached page as a visitor does.
- admin-branding, content-authority, content-model, landing-hub, landing-multi-offer, scope, seo-surfaces, verification: none of them sets health behavior.
- Probe rules not applying: Deploy (L4), Go-live (L8), Email (L8), Cache, Seed options, Setup seed, Import, `$media`, PUT round-trip (L6, L7).

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

How each rule applies here:
- Never mock auth: live checks use the real account token and the real `EMDASH_TOKEN`. Unit tests replay recorded responses only.
- Server-side authorization on every non-public path: the watch Worker has no HTTP route (`fetch` returns 404) and `workers_dev` is off. The bucket stays private.
- State changes as real backend mutations: alerts are real R2 objects. Delivery is a real `send_email` call recorded under `_alerts/sent/`. Removal is proven by a read-back.
- No hardcoded secrets: env names come from L4's registry block. `EMDASH_TOKEN` is read per client repo and never printed.
- No vanity tests: each check test uses one recorded pass and one recorded fail response from the live run.
- Negative and edge cases: a 500 homepage, a repeated failure (no duplicate alert), recovery, the D1 threshold boundary, a stale backup, an overdue item compared with one due soon, and a stale heartbeat alerting once.
- End-to-end flow: non-browser. Criteria 3 to 6 are real invocations. The health records and `_alerts/sent/` objects are the artifacts. Inbox receipt is confirmed by the operator at the `emdash-alert-test` checkpoint, which runs before L8's handoff. (A,B,C)
- Cheapest sufficient test: the check logic and `planWatch` are unit tests. Email delivery, cron firing and Cloudflare reads are live, because no local test proves them.
- Chain triggers: this leaf consumes L11's run record, heartbeat and alert shape, replayed from L11's recorded live run. Its own recorded responses (Builds list, GraphQL invocations, dashboard, content lists, usage) come from one real run, with date and capture command, and are re-recorded when a call changes.
- Slow or live-run fixes: they follow the standing rule.
- Writer and checker share one rule: the stale limits (`HEALTH_MAX_AGE_MINUTES = 120`, `BACKUP_MAX_AGE_MINUTES = 1560`) and the D1 threshold live in one module, `scripts/libraries/health-rules.ts`. That module is imported by the health run and bundled into the watch Worker.
- Agent-owned work: all steps are agent work. Inbox receipt is the operator checkpoint of this leaf's `emdash-alert-test` phase. (A,B,C)
- Secrets in the consumer repo `.env`: the health run reads each client repo's `.env` through `cwd`. The watch Worker holds no API token. It only has bindings to the bucket and `send_email`. No credential leaves the machine.

## Leaf architecture

### Owned surfaces (under `.claude/skills/admin-emdash-fleet/`, created by L11)
- `SKILL.md`: add routes:
  - `health: [phases/health]`
  - `watch-install: [phases/watch-install]`
  - `alert-test: [phases/alert-test]`
- `subroutines/phases/health.md`, `watch-install.md` and `alert-test.md`.
- `.claude/extensions/emdash-cms/extension.yaml` (L8's file, overlap only): insert `{name: emdash-alert-test, skill: admin-emdash-fleet, route: alert-test, checkpoint: true}` right after L11's `emdash-restore-drill` and before `emdash-go-live-ready`. (A,B,C)
- `data/health-record.schema.json`: `{worker, run_id, checked_at, checks: [{id, status: "pass" | "fail" | "unknown", observed, raw_status}]}`.
- `data/fleet-heartbeat.schema.json` (L11's): add `kind: "health"`.
- `scripts/libraries/health-rules.ts`: the thresholds, and `transitions(previous, current): Alert[]`.
- `scripts/libraries/health-checks.ts`: one function per check, each returning a `CheckResult`:
  - `homepage`: `checkLiveness` imported from `dev-cf-workers-deploy/scripts/deploy-core.ts`, with a 120 s timeout on `worker.emdash.site_url` and `liveness_routes`
  - `sitemap`: `verifyDeployedSitemap` from the same file
  - `adminLogin`: anonymous `GET /_emdash/admin` must return 302 with `Location` ending `/_emdash/admin/login`
  - `latestBuild`: `GET /builds/workers/{worker_tag}/builds`, newest first, must be success. `worker_tag` is L4's `worker.emdash.resources.worker_tag`. (A,C)
  - `scheduledTask`: `GET /_emdash/api/dashboard` with `Authorization: Bearer $EMDASH_TOKEN`. EmDash writes `system:scheduler:last_completed_at` after every scheduled run and reports `schedulerHealth.status` as `healthy` within 5 minutes of it, else `stale`, or `unknown` when it was never written (`emdash/src/scheduler-health.ts`). The check passes only on `healthy`.
  - `workerErrors`: GraphQL `workersInvocationsAdaptive` for `scriptName` over the last hour, grouped by `status`. It fails when any status other than `success` has requests. The dataset has no event-type dimension, so it cannot separate scheduled runs from fetches, which is why recency comes from the scheduler heartbeat.
  - `overduePublications`:
    1. The same dashboard response lists each collection with `overdueScheduled`, counting rows whose `scheduled_at` is at or before now.
    2. For each collection with a count above 0, `GET /_emdash/api/content/{collection}?status=scheduled`, plus `status=published` for items with `scheduledAt` set. The cursor pages are walked with an explicit limit.
    3. The check fails when any `scheduledAt` is more than 5 minutes past. The grace covers an item due just before the next scheduler tick.
  - `backupFreshness`: reads `_runner/backup/<worker>.json` through L11's `readBackupObject`. It fails when `status` is not ok or the record is older than `BACKUP_MAX_AGE_MINUTES`.
  - `usage`:
    - D1 `GET /d1/database/{id}` `file_size`, failing at 80% of 10 GB
    - R2 `wrangler r2 bucket info <media_bucket>`, recorded
    - Images from the account analytics GraphQL images dataset, recorded
- `scripts/run-health.ts --fleet <path>`: for each site, spawns `bun <skill>/scripts/health-site.ts --workspace <ws>` with `cwd: repo_root`. It then writes `_runner/health-heartbeat.json` per account, including every site's `alert_inbox`.
- `scripts/health-site.ts`:
  1. Runs every check.
  2. Reads the previous `_runner/health/<worker>.json`.
  3. Writes an alert for each transition through L11's `writeAlert` with `source: "health"`.
  4. Writes the new health record.
- `kit/fleet-watch/worker.ts`: `scheduled()` calls the pure `planWatch(now, heartbeats, queued, state)` and executes the plan:
  1. `env.ALERT.send({from: {name: env.FROM_NAME, email: env.FROM_EMAIL}, to, subject, text})`. A `from` without `name` throws `Incorrect type for the 'name' field on 'EmailAddress'` (operations Probes, S6).
  2. On a send that returned a messageId: put `_alerts/sent/<id>.json` with `{ok: true, message_id, sent_at}`, then delete `_alerts/<id>.json` and `head` it to prove the deletion. (A,B)
  3. On a throw or a send with no messageId: put `_alerts/failed/<id>.json` with `{ok: false, error, attempts, last_attempt_at}` and leave `_alerts/<id>.json` queued, so the next cron retries it. The queue listing uses delimiter `/`, so `sent/` and `failed/` are never read as queued alerts. (A,B)
  4. Update `_runner/watch-state.json`. A runner alert counts as sent for its stale period only after step 2 succeeds for it. (A,B)

  `fetch()` returns 404.
- `kit/fleet-watch/plan-watch.ts`: the pure planner, imported by tests. It returns a send for every queued alert, including one with an earlier failed attempt. (A,B)
- `scripts/run-watch-install.ts --workspace <ws>`, with `cwd` set to a client repo of the account:
  - Renders `wrangler.jsonc` in a temp dir with these values:
    - `name: "emdash-fleet-watch"`
    - `main` set to the kit worker
    - `r2_buckets: [{binding: "BACKUP", bucket_name}]`
    - `send_email: [{name: "ALERT"}]`
    - `vars: {FROM_EMAIL: "alerts@<sender domain>", FROM_NAME: "<LABEL> alerts"}`
    - `triggers.crons: ["*/10 * * * *"]`
    - `workers_dev: false`
  - Deploys it with L4's project runner using `--config`.
  - Reads back `GET /workers/scripts/emdash-fleet-watch/schedules` and `/settings`.
  - Polls GraphQL `workersInvocationsAdaptive` for `emdash-fleet-watch` every 60 s for up to 60 minutes and records the first invocation's bucket. The first run after a deploy can lag (operations Probes, S6).
- `scripts/run-alert-test.ts --workspace <ws>`: halts with `FLEET_WATCH_MISSING` when `GET /workers/scripts` lacks `emdash-fleet-watch`. The halt names the one-time command `admin-emdash-fleet watch-install`. (A,B) Then it writes an alert with `source: "health"` and subject "Alert test". It polls `_alerts/sent/<id>.json` for up to 60 minutes and exits 0 only when it shows `ok: true` and a messageId.
- `scripts/run-schedule-install.ts` (L11's): add `emdash-fleet-health.service` and `.timer` with `OnCalendar=hourly UTC` and `Persistent=true` to `FLEET_UNITS`. L11's installer reads back `list-timers`, `Result` and `ExecMainStatus` for every unit in `FLEET_UNITS`. (A,B,C)
- `test/health-*.test.ts`, `test/plan-watch.test.ts` and `test/fixtures/health/` (the recorded responses).

### Exclusions
- There is no backup logic (L11).
- There is no upgrade and no version check (L13, and 2a revised).
- There is no Time Travel restore.
- There are no Cloudflare notification policy reads or writes.

### Dependencies
- Blocked by `emdash-deploy-profile` (L4). This leaf uses L4's project runner, `resolveEmdashAccount` (sender domain only), `worker.emdash.site_url`, `alert_inbox` and `resources.worker_tag`. (A,B,C)
- Watch owner: this leaf's criterion 4 runs `watch-install` on the `TAMDOMA` account. A new account's first handoff runs `admin-emdash-fleet watch-install` when `alert-test` halts with `FLEET_WATCH_MISSING`. L8's phase list stays unchanged. (A,B)
- Blocked by `emdash-launch` (L8). The live criteria use L8's launch as the initialized-site fixture, with the EmDash cron and the `admin`-scoped `EMDASH_TOKEN` that L8 creates. This leaf also inserts its phase into L8's `extension.yaml`. L8 does not depend on this leaf. (A,B,C)
- Blocked by `emdash-fleet-backup` (L11). This leaf adds routes to the `admin-emdash-fleet` skill that L11 creates. It reads L11's run record and heartbeat, reuses L11's `writeAlert`, `readBackupObject`, fleet file, alert schema and `FLEET_UNITS` installer, and its criteria need a real L11 backup to exist. This is a code and data prerequisite, not file overlap.
