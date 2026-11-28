---
name: backup
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Back up every site in the fleet file to its account's backup bucket and write one heartbeat per account.
inputs:
  required:
    - key: fleet_path
      type: string
      description: Absolute path of the fleet file listing `{repo_root, workspace}` sites.
outputs:
  - key: backup_exit_code
    type: number
---

# Backup

The daily timer runs this route. Run it by hand the same way.

Run:

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet <abs path>
```

`run-backup.ts` reads the fleet file and runs `backup-site.ts --workspace <ws>` once per site with `cwd` set to the site's `repo_root`. Each child gets only ordinary execution variables (`childEnv`), so it loads its own credentials from the client repo's `.env`. A failed site never stops the others. A `repo_root` that no longer exists fails that site with a stderr line naming the workspace and path. After the loop it runs `write-heartbeat.ts` once per account, from the first site of that account, and exits non-zero when any site or heartbeat failed.

Steps `backup-site.ts` runs for one site. Its Wrangler commands run from the site's app root: `repo_root` joined with `worker.repo_subdirectory`, which is `repo_root` itself when the subdirectory is `/`.

1. `wrangler d1 time-travel info <db> --json`, keep the bookmark.
2. Export the schema objects by name. First read `sqlite_master` with `wrangler d1 execute <db> --remote --json --command "SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name"`. A `view`, or a `CREATE VIRTUAL TABLE` that is not `_emdash_fts_*`, halts `EXPORT_UNSUPPORTED_OBJECT` naming the object before anything is uploaded: a by-name export reproduces tables, indexes and triggers only. Then one `wrangler d1 export <db> --remote --table <t> ... --output <tmp>` through `exportToFile` listing every table except `_emdash_fts_*`, `sqlite_*` and `_cf_*`. The output holds a presigned URL and is never stored or logged. A second `sqlite_master` read must match the first, else `EXPORT_SCHEMA_CHANGED`: the table walk is only one snapshot if the schema did not move under it. Index and trigger SQL from the first read is appended to the dump, trimmed, because a table export carries no index or trigger definitions.
3. Upload to `sites/<worker>/<run_id>/d1.sql`, read back, compare sha256.
4. `export-tool.py media-keys` on the export. Every `content_hash` must be `sha1:<hex>`. A null or other value fails the site with `MEDIA_HASH_UNVERIFIABLE`.
5. For each key: `r2 object get` from the media bucket, sha1 compared to `content_hash` (`MEDIA_HASH_MISMATCH` on a difference), upload to `sites/<worker>/<run_id>/media/<key>` and read back.
6. Active version is the Worker version ID serving 100% in the newest deployment (`versions[].version_id`, not the deployment `id`). A newest deployment without exactly one version at 100% fails the site with `DEPLOYED_COMMIT_UNVERIFIED`.
7. `deployed_commit` is never local `HEAD`. The newest deployment's `created_on` must fall inside the newest successful Build's `running_on` to `stopped_on` window, else `DEPLOYED_COMMIT_UNVERIFIED` and no manifest is written. Then:
   - A push Build has a `commit_hash`: it is `deployed_commit` and `deployed_commit_source` is `build`.
   - A manual Build (started through the Builds API) has an empty `commit_hash` and a `branch`: `deployed_commit` is `git rev-list -1 --first-parent --before=<running_on> origin/<branch>` run in the client repo from local history, with no `git fetch`, and `deployed_commit_source` is `inferred`.
   - A missing `origin/<branch>` ref, a git failure, an empty result, or a Build with neither `commit_hash` nor `branch` halts `DEPLOYED_COMMIT_UNVERIFIED` with the branch and `running_on`.
   - Every new manifest carries `deployed_commit_source`. A manifest written before the field existed has none and means `build`. The drill reads both.
8. `emdash` and `@emdash-cms/cloudflare` versions and the `bun.lock` sha256 come from `git show <deployed_commit>:<file>`, with `<file>` read inside `worker.repo_subdirectory` (`website/package.json`, `website/bun.lock`). A commit missing locally halts `DEPLOYED_COMMIT_MISSING_LOCALLY`. For a subfolder deployment a missing `website/bun.lock` halts `SUBFOLDER_LOCKFILE_MISSING`, and the root `bun.lock` is never read in its place.
9. Write `sites/<worker>/<run_id>/manifest.json`, then the run record `_runner/backup/<worker>.json`.

On any failure the site writes a run record with `status: "failed"` and one alert `_alerts/<run_id>-<worker>.json` (`source: "backup"`, inbox from `worker.emdash.alert_inbox`, or for a registered site whose config lost that block from its prior run record), then exits non-zero. The last stdout line of `backup-site.ts` is always the `SiteResult` JSON: `{worker, status, alert_inbox, account_label, run_id}`. Temp files are removed on exit.

Outputs in the backup bucket: `sites/<worker>/<run_id>/{d1.sql,manifest.json,media/*}`, `_runner/backup/<worker>.json`, `_runner/backup-heartbeat.json`, `_alerts/*`.

Halts a backup can surface: `DEPLOYED_COMMIT_MISSING_LOCALLY`, `DEPLOYED_COMMIT_UNVERIFIED`, `MEDIA_HASH_MISMATCH`, `MEDIA_HASH_UNVERIFIABLE`, `UPLOAD_READBACK_MISMATCH`, `BACKUP_KEY_EXISTS`, `EXPORT_SCHEMA_CHANGED`, `EXPORT_UNSUPPORTED_OBJECT`, `SUBFOLDER_LOCKFILE_MISSING`.

Rules: nothing under `sites/` is deleted (expiry is the 31 day lifecycle rule) and no script runs `time-travel restore`. A site whose config now says `runtime: static` still gets the failed run record, the alert and a failed `SiteResult`, with the inbox from `worker.emdash.alert_inbox` or, when the config lost that block, from its prior run record, and is listed as failed in its account heartbeat. A child that dies for any other reason before its result line counts as failed and is missing from the heartbeats.
