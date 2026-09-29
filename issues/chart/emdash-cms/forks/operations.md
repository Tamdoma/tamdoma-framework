# Operations

## Question
Q1. Who owns backups (the JSON backup cannot be restored), EmDash upgrades and core migrations (`emdash migrate --check`) after handoff to the client?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- B map F12, C map Q4.
- Field reports (A,B): back up `EMDASH_ENCRYPTION_KEY` separately; it protects encrypted settings (secrets.mdx:29-45). Pin the CLI and server to the same version and always pass an explicit target URL. Bulk publishes can trigger alert-email bursts (B F4, F17, F21).
- Round 2026-09-29: `slots/operations-merged.md` (A,B,C with rebuttals).
- The admin's JSON backup can't be restored. Restores are D1 Time Travel (30 days on paid) or `d1 export`. R2 has no versioning. The encryption key is never in the database (guides/backups.mdx:8-12,82-137, deployment/secrets.mdx:29-49).
- `emdash` and `@emdash-cms/cloudflare` pin to the same exact version, and the CLI ships in `emdash`. Migrations run on first request by default, go forward only, and `migrate --check` targets the D1 database (deployment/updating.mdx:17, core-migrations.mdx:8-96).
- EmDash 1.0.1 sends no alert emails. The field report's bursts came from the excluded write-back worker. A failed scheduled task is only logged (packages/cloudflare/src/worker.ts:92-116).
- Upgrade shape, focused check 2026-09-29 (`slots/operations-upgrade-shape.md`, `slots/operations-final-check-{B,C}.md`): public media is served under `/_emdash/api/media/file/...` and `/_emdash/media/asset/...` (packages/core/src/astro/integration/routes.ts:261-301), so a freeze on all of `/_emdash/*` would break images (B,C). The cron runs `runScheduledTasks()` outside HTTP, so Access doesn't stop it (packages/cloudflare/src/worker.ts:42-56,92-110, B,C). The recovery point must come after the freeze (B).

## Taken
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
- N4: the backup bucket moves to the main paid account. A proposed guard, awaiting operator answer: an R2 bucket lock rule keeps each backup undeletable for 30 days, so a bad token or script can't wipe backups. Account suspension still reaches both.

Operator 2026-09-29, verbatim: "n4 - lock" and "n9 - this is per project, a variable"
- N4 lock: the backup bucket on the main account gets an R2 bucket lock rule with 30-day retention. Bucket lock create and a refused delete are probes.
- N9: the alert inbox is a per-project value in the project's deploy config, not one agency inbox. The hourly health run and the daily backup send their alerts to it. Cloudflare's own account notifications stay account-wide.

## Probes
- S2 bucket lock. Identity: Tamdoma account through `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (user-owned token), wrangler 4.143.1 project-local, run by `scratchpad/probe-wr.ts` and `probe-cf.ts` which redact the account ID and token. Date 2026-09-29.
  - `wrangler r2 bucket lock add emdash-probe-backup probe-lock locked/ --retention-days 1`, then `lock list`: rule enabled.
  - `r2 object put` then `r2 object delete` on a locked object: wrangler printed "Delete complete", but `r2 object get` still returned the object. The lock holds, and wrangler's delete output can't be trusted. Rule: backup and cleanup scripts prove state by reading it back, never by the delete command's output.
  - Limit: the probe used a 1-day rule on one prefix, so cleanup of the probe bucket waits a day. Production uses 30 days.
- S3 D1 backup with data (2026-09-29). After import, `wrangler d1 export emdash-probe --remote --output <file>` downloaded 133,262 bytes with 238 `INSERT` rows. `d1 time-travel info` bookmark advanced from `00000001-…` to `00000003-…`. Limit: restoring from the export or the bookmark isn't tested.
- S3 D1 restore (2026-09-29, same identity). Target: throwaway `wrangler d1 create emdash-probe-restore`.
  - `wrangler d1 execute emdash-probe-restore --remote --file <export>.sql --yes`: `✘ {"D1_RESET_DO":true}`, twice, and the log has no detail. The same file replays in `sqlite3 -bail :memory:` with no error. Tables-plus-data as one file fails the same way.
  - A split load succeeds: (1) every `CREATE TABLE` in one file, (2) the INSERTs one file per table, each starting with `PRAGMA defer_foreign_keys=TRUE;`, (3) indexes and triggers in one file (208 queries). The restored DB matches the source: 72 tables, 23 triggers, 278 indexes, `ec_pages` 2, `ec_site` 1, `users` 1, `_emdash_redirects` 3, `media` 1, `revisions` 5.
  - Root cause (slot B, `../slots/restore-consult-B-answer.md`, sources read 2026-09-29: workerd #2471, developer-platform #41 and #46, D1 import and foreign-key docs): the export creates and fills tables in creation order, so it inserts into `media`, which references `media_folders`, before `media_folders` exists. D1 enforces foreign keys, and deferral can't cover a missing table. Wrangler surfaces this as the opaque `D1_RESET_DO`. Changing the wrangler version isn't a known fix.
  - One-file fix proven: the export's statements were split with `sqlite3.complete_statement` (so trigger bodies stay whole) and reordered as PRAGMA, all `CREATE TABLE`, all `INSERT`, then indexes and triggers. The result passed local `foreign_key_check` and `integrity_check`. `wrangler d1 execute emdash-probe-restore2 --remote --file <reordered>.sql --yes`: 518 queries, no error. Exporting the restored DB and sorting both files' statements: identical, 1,477 statements.
  - Rule for L11: backups store the raw export. Recovery reorders it into one file, loads it into a fresh isolated D1, and passes only when the re-export's sorted statements equal the backup's. Time Travel is for rollback of the live DB (O1). The export is for independent recovery (O2), and the drill is required before claiming a backup is recoverable (B D1).
  - Limit: pointing a Worker at a restored DB, and `d1 time-travel restore`, aren't tested.
- S3 Time Travel restore (2026-09-29). `wrangler d1 time-travel restore emdash-probe --bookmark=<post-import bookmark>`: "restored back to bookmark", and it prints an undo bookmark. Read-back: 72 tables, `ec_pages` 2, `users` 1, `_emdash_redirects` 3, and `GET /` 200 right after.
  - Pitfall: wrangler's "OK to proceed (y/N)" prompt falls back to **yes** non-interactively. Rule for L11 and L12: no script runs `time-travel restore` automatically. Restore is an operator-run step with the bookmark and undo bookmark recorded.
  - Limit: a restore to a point with different data, and Time Travel's retention window on this plan, aren't tested.
