### 1 · Backups and restore

The JSON backup cannot be imported, and the daily automatic backup is that JSON in the media bucket (guides/backups.mdx:8,40,54-68). Restores: D1 Time Travel, always on, in place, 30 days on Paid (developers.cloudflare.com/d1/reference/time-travel), or a `wrangler d1 export` file loaded into a database (backups.mdx:125-137). Neither restores R2 media or `EMDASH_ENCRYPTION_KEY` (backups.mdx:116), and media needs an object copy elsewhere (:82-100). The key is never in the database and belongs in a secret manager plus a recovery copy (deployment/secrets.mdx:29-46).

- **1a (recommended)** The agency owns restore, and Time Travel is the restore. Before every upgrade and monthly, one framework script records the bookmark, runs `d1 export`, and syncs media to an agency backup bucket in another account. Every secret lives in the agency secret manager under the registry env names. Drill, before handoff and after each upgrade, load the export into a recovery D1 and media into a recovery bucket, point a throwaway Worker at both, sign in, read a page, publish a disposable edit, read a media file (backups.mdx:100,137,148).
- **1b** The admin's daily backups. JSON, not restorable.
- **1c** The client owns backups. Clients are Editors with no account access (editor-access Q1).

Pitfalls: Time Travel overwrites in place, export first. Archives share the media bucket and would be public on a public R2 domain (backups.mdx:71-77), so media stays behind EmDash.

### 2 · Upgrades and migrations

`emdash` and `@emdash-cms/cloudflare` share one version and must match exactly (deployment/updating.mdx:17), and the CLI is the project's `emdash` package, so one exact pin covers both. Migrations apply on the first request after deploy (deployment/cloudflare.mdx:105). `emdash migrate --check` exits non-zero on pending or unknown migrations and reads the build's manifest (deployment/core-migrations.mdx:16,22,39). Reinstalling the previous version does not undo migrations, so an old build that cannot use the migrated database needs both restored together (updating.mdx:123). Worker rollback never touches D1 (developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks).

- **2a (recommended)** Upgrades are a framework release with both packages pinned exactly. Per site: bookmark and export, Builds deploy, `migrate --check` from the same build, then the smoke in updating.mdx:81, on an agency canary site first. Rollback: Worker rollback when the old build works with the migrated database, else Time Travel to the bookmark. Only that case loses client edits since the bookmark, so upgrades run in an announced window.
- **2b** Clients upgrade. No repo or account.
- **2c** Automatic dependency bumps. No exact pair, no check.

Pitfall: the CLI targets localhost without an explicit URL (emdash-extension-pitfalls.md:20), so every CLI call passes the site URL from the receipt.

### 3 · Monitoring and alerts

EmDash 1.0.1 sends no alert emails. The field report's bursts came from the operator's GitHub write-back worker (emdash-extension-pitfalls.md:38,54), which this design lacks. Cloudflare offers an image transformation alert on all plans, usage billing on Pro and above, and no Workers, D1 or R2 alert types (developers.cloudflare.com/notifications/notification-available).

- **3a (recommended)** One agency mailbox on each account's Cloudflare notifications: image transformation alert and usage billing where allowed. The monthly backup script also fetches each site's homepage, sitemap and admin login page and reads D1, R2 and Images usage.
- **3b** External uptime monitoring per site. Cost per site.
- **3c** Wait for client calls.

Pitfall: whether Builds emails failed builds is a probe. Until proven, the script reads the latest build status.
