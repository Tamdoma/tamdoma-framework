This round settles who keeps client EmDash sites safe after launch: backups and restore, upgrades, and monitoring. It's the last open fork. EmDash clone `docs/src/content/docs/` and `packages/`, read 2026-09-29.

### 1 · What backs up a site, and who restores it?

The admin's daily backup is a JSON file EmDash can't restore from (guides/backups.mdx:8-12,40,54-68). Real restores are D1 Time Travel, automatic and in place for 30 days on the paid plan, or a `wrangler d1 export` loaded into an empty database (backups.mdx:116-137, developers.cloudflare.com/d1/reference/time-travel). Neither covers media in R2, which has no versioning, so media needs its own copy (backups.mdx:82-100, developers.cloudflare.com/r2/api/s3/api, B). `EMDASH_ENCRYPTION_KEY` is never in the database and belongs in a secret manager (deployment/secrets.mdx:29-46). Clients are Editors with no account access, so they can't own this (C).

Research: better-than-training · sources above, site-transfer.mdx:15-23 (a transfer package leaves out accounts and tokens, B) · both peers give restore to the agency with the same tools. They split on how often.

- **1a (recommended, A,B,C)** The agency owns restore. Time Travel is the everyday restore for the database. One agency fleet script runs daily over every EmDash site in the registry. It takes a `d1 export` and dated media copies to a backup bucket in a separate agency account, keeping 30 days, so a deleted or replaced image can be recovered. Deletions are never mirrored (B). Each run records the Time Travel bookmark and the code and lockfile version, and checks that every image the saved database points to is in the copy (B). Every secret lives in the agency secret manager under the registry env names, including the full encryption-key rotation list for as long as backups that need it are kept (secrets.mdx:42-49, B).
- **1b** The same script, run monthly and before every upgrade. The database is still covered daily by Time Travel, but R2 keeps no history, so an image deleted or replaced since the last run is gone. C proposed this, then withdrew it for that reason.
- **1c** Rely on the admin's daily JSON backups. They can't be restored.

Restore drill, before handoff and after each upgrade: load the export and media into a recovery D1 and bucket, point a throwaway Worker at them with the secrets, sign in, read a page, check media, and publish and delete a disposable edit. Scheduled tasks and outbound email stay off in the copy (B,C).

Pitfalls: Time Travel overwrites in place, so export first (C). The JSON archives share the media bucket and would be public on a public R2 domain, so media stays served through EmDash (backups.mdx:71-77, C). A shared landing site restores all its offers together (B).

### 2 · Who upgrades EmDash, and how does a bad upgrade roll back?

`emdash` and `@emdash-cms/cloudflare` must be the exact same version, and the CLI ships inside `emdash`, so one exact pin covers all three (deployment/updating.mdx:17, core/package.json:2-9, B,C). Migrations run on the first request after deploy by default and only go forward. `emdash migrate --check` fails on pending or unknown migrations (deployment/core-migrations.mdx:8-46, deployment/cloudflare.mdx:105). Rolling back the Worker never touches D1 (developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks, C).

- **2a (recommended, A,B,C)** Upgrades are a framework release. The agency reviews releases monthly and security fixes right away. Per site: bookmark and export, Builds deploy, `migrate --check` from the same build, then smoke checks. It runs on an agency canary site first, then the fleet. Rollback is the Worker's previous version when it works with the migrated database, otherwise Time Travel to the bookmark. Only the second case loses client edits since the bookmark, so the upgrade runs in an edit freeze. Clients are told not to edit and scheduled publishing is paused until acceptance passes. After editing reopens, a problem is fixed forward and the database is never rewound (backups.mdx:110-116, B).
- **2b** Clients upgrade. They have no repo or account access.
- **2c** Automatic dependency bumps. No exact pin and no check.

Pitfalls: CLI calls against a site target localhost unless given a URL, so they pass the site URL from the receipt (emdash-extension-pitfalls.md:20, C). `emdash migrate` is different: it targets the D1 database named by the build and Wrangler config, not the site URL (deployment/core-migrations.mdx:50-96, B). B would move migrations into the Builds step instead of the first request. C keeps EmDash's default plus the check.

### 3 · What does the agency watch after launch?

EmDash 1.0.1 sends no alert emails of its own. The field report's email bursts came from the git write-back worker, which this design excludes (emdash-extension-pitfalls.md:38,54, B,C). A failed scheduled task is caught and only logged (packages/cloudflare/src/worker.ts:92-116, B). Cloudflare notifications cover image transformations on all plans and usage billing on Pro and up, with no Workers, D1 or R2 alert types (developers.cloudflare.com/notifications/notification-available, C).

- **3a (recommended, A,B,C)** One agency mailbox on each account's Cloudflare notifications. A health run, hourly and separate from the daily backup, checks each site: homepage, sitemap and admin login respond, the latest Builds run passed, the scheduled task ran recently, no publication is overdue, the backup is fresh, and D1, R2 and Images usage. It also reads scheduled-task errors, because a failed run is only logged. The runner's own failure alert is watched separately, so a dead runner can't hide. Alert delivery is tested before handoff (B).
- **3b** External uptime monitoring per site. It costs per site and misses scheduled-task and backup health.
- **3c** Wait for the client to call.

Pitfall: whether Builds emails a failed build is a probe. Until then, the script reads the latest build status (C).

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check
- 1b: C withdrew it. Only a daily run makes a deleted or replaced image recoverable.
- The runner for the scheduled jobs (agency machine, CI or a Worker) is a leaf detail and a probe.
- Migrations: first request plus check (C) or in the Builds step (B). Both keep the check and the edit freeze.
- Rebuttals (`operations-rebuttal-{B,C}.md`) corrected: `migrate` targets the database, not the URL (B), an edit freeze instead of just an announcement (B), dated media copies, lockfile and key list (B), hourly health separate from backups with a runner watch (B). C had none and withdrew 1b.
