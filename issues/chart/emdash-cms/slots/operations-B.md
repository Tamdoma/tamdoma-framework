Evidence: `D` = EmDash clone `docs/src/content/docs/`, `P` = its `packages/`, `S` = framework `.claude/skills/`. Recommendations, not completed operational tests.

### Q1. Recovery

**O1, recommended:** agency owns recovery after handoff. Use Paid D1's [30-day Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) plus daily offsite SQL exports and dated media snapshots, retained 30 days and before risky changes. Record matching code, lockfile, database bookmark and media manifest. Coordinate database/media capture under a write pause, including scheduled writers. Target at most 24-hour offsite data loss; measure recovery time in the drill.

Time Travel restores the entire database, not media or runtime secrets. SQL restores into an empty D1. `site export` packages import into empty EmDash content areas with media, but omit accounts, tokens and plugin secrets. Automatic JSON backups cannot be imported (`D/guides/backups.mdx:8–12,116–137,150–158`; `site-transfer.mdx:15–23`). Neither JSON nor a transfer package replaces disaster recovery.

R2 lacks [S3 versioning](https://developers.cloudflare.com/r2/api/s3/api/). Keep independent snapshots, not a mirror that propagates deletion. [Lifecycle expiry](https://developers.cloudflare.com/r2/buckets/object-lifecycles/) manages retention, not recovery.

Store OAuth, form/provider credentials and the complete encryption-key rotation list in the agency secret manager with separate recovery access. Inject Worker secrets from env; registry files contain env names, not values (`D/deployment/secrets.mdx:10–24,42–47`; `S/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts:7–17`). Encryption keys protect plugin settings, not every database row.

Drill before handoff and quarterly: restore SQL and media into isolated D1/R2, deploy matching code, restore secrets, verify known drafts/revisions, media hashes, agency login through a recovery callback, then edit/publish/upload/delete disposable content. Disable copied schedules and outbound integrations until intentionally tested. Record results and elapsed time. Production-domain passkeys need a separate origin-aware check.

### Q2. Upgrades

**O2, recommended:** agency reviews releases monthly and security fixes promptly, rehearses on a restored copy, then upgrades one canary before the fleet. Pin core, CLI and matching adapters exactly with a lockfile. The CLI ships in `emdash` (`P/core/package.json:2–9`); avoid global/latest CLI execution. Review release notes, including internal API changes (`P/core/CHANGELOG.md:3–17`).

Use one serialized build → migration → deploy pipeline per D1. Default `auto` migrates on first request; prefer deployment-managed migrations with runtime `check`. Use the generated manifest, reviewed target fingerprint, `migrate --status`, apply, then `migrate --check`. Pending and unknown records are different failures; interrupted migrations need status inspection (`D/deployment/core-migrations.mdx:8–46,102–112`; `reference/cli.mdx:119–143`). Wire this into existing [Workers Builds commands](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), not a competing deploy pipeline.

Migrations are forward-only. Keep writes paused through acceptance for a genuinely lossless rollback window. After reopening, preserve current D1/R2 and prefer forward repair. Reverting code is safe only with proven schema compatibility; restoring an older database loses subsequent edits unless explicitly reconciled. A shared landing hub restores all offers together.

### Q3. Monitoring

**O3, recommended:** agency operations inbox/on-call owns uptime, Worker errors, failed Builds, cron freshness, overdue publications, backup age, email failures, D1 query/storage usage and Images spend. Test alert delivery before handoff.

Cron failures are caught and logged (`P/cloudflare/src/worker.ts:92–116`), so invocation success alone is insufficient. Match cron expressions (`D/deployment/cloudflare.mdx:94`). Bulk-publish email bursts in the field reports concern excluded sync-worker behavior, not proven native alerts. Probe actual senders, notify operations before bulk work and deduplicate repeated incidents without suppressing real failures.
