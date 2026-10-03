# Brief V3 — live re-verification for check.fix (B F2): fresh health record with real R2 measurements

## Situation

You are a worker in worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run`
(branch `emdash-health-run`, head `bdc9d771f`). Slot B's check.repair changed the `usage` check in
`.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts` (commit `e2199de5a`): the R2
`wrangler r2 bucket info <media_bucket> --json` output is now retained verbatim in `observed` instead of
a line count. B handed the required live re-verification to slot A. Your job: re-create the minimal live
surface for the deleted fixture site `emdash-health-v0`, run `run-health.ts`, save the persisted health
record (showing real `object_count`/`bucket_size` in the `usage` check's `observed`) and the heartbeat
read-back, then clean up with authenticated absence read-backs.

Do NOT commit anything to the branch. Do NOT edit files under `.claude/` or the leaf folder's other
files. Evidence goes under
`/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-health-run/implementation/evidence/v3/`.

## Hard rules

- Never open, print, or write `.env` / `.env.*` with file tools. Check presence by name via a
  `bun --env-file=<file> -e 'console.log(process.env.X===undefined?"absent":"present")'` one-liner
  only. Scripts may load env via `bun --env-file=<path>`.
- Run every leaf script and every helper from the fixture project with
  `cd /tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/proj` and
  `bun --env-file=.env ...`. `bun --env-file` suppresses cwd `.env` auto-load; `Bun.spawn({env})`
  replaces env wholesale.
- Wrangler is project-local: `<proj>/node_modules/.bin/wrangler`, run with `cwd=<proj>` and env
  `{PATH, HOME, CLOUDFLARE_API_TOKEN: $TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN, CLOUDFLARE_ACCOUNT_ID:
  $TAMDOMA_CF_ACCOUNT_ID}` (see `/tmp/emdash-health-v1/r2.ts` for a working template).
- Emails to `ops@mdconsultingny.com` are real and expected; do not send any — alerts must not fire.
- No commits anywhere. Save outputs to the evidence dir as you go.

## Resources to re-create (all on the TAMDOMA account)

Names are fixed (other config references them); IDs will be new.

1. `wrangler d1 create emdash-health-v0-emdash` → new database_id.
2. `wrangler kv namespace create emdash-health-v0-emdash-session` → new id.
3. `wrangler r2 bucket create emdash-health-v0-emdash-media`.
4. Update `wrangler.jsonc` at proj root: `d1_databases[0].database_id` and `kv_namespaces[0].id` to the
   new values. (`bucket_name` and `database_name` fields stay.)
5. Update `.spec/workspaces/website/infrastructure/deploy.yaml`: `worker.emdash.resources.d1_database_id`
   and `worker.emdash.resources.session_kv_id` to the new ids. Keep `worker_tag` as-is.
6. EmDash needs its schema before `/_emdash/api/*` answers. Reuse the proven approach in
   `/tmp/emdash-health-v1/recover-env.ts`: run migrations if the emdash CLI exposes one
   (`<proj>/node_modules/.bin/emdash` may have a migrate/deploy step — check `emdash --help` and how
   `src/worker.ts`/`package.json` scripts bootstrap the DB), else create the `_emdash_api_tokens` table
   minimally and insert the SHA-256-base64url hash of `$EMDASH_TOKEN` with scope `["admin"]` as
   `recover-env.ts` does. If emdash has a proper schema migration command, prefer it.
7. `wrangler deploy` from the proj root (uses `wrangler.jsonc`, `main: ./src/worker.ts`). The deploy
   must succeed; workers.dev serving the site is the goal. `EMDASH_SITE_URL` var is already set in
   `wrangler.jsonc`.
8. Wait for deploy propagation, then confirm `GET https://emdash-health-v0.withered-silence-050f.workers.dev/`
   returns 200 and `GET /_emdash/api/dashboard` with `Authorization: Bearer $EMDASH_TOKEN` returns 200.
   Save both status codes to `evidence/v3/v3-site-up.txt`.
9. Run one backup so `backup-freshness` has a real record:
   `bun --env-file=.env <worktree>/.claude/skills/admin-emdash-fleet/scripts/backup-site.ts --workspace website`
   (worktree = the worktree path above). Save the last stdout line (the `SiteResult` JSON) to
   `evidence/v3/v3-backup-result.json`. A non-zero exit is acceptable for the health record goal, but
   a pass proves backup-freshness too — prefer fixing simple breakage (e.g. missing bucket objects) over
   skipping it.
10. Run the health route:
    `bun --env-file=.env <worktree>/.claude/skills/admin-emdash-fleet/scripts/run-health.ts --fleet /tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml`
    from the proj dir. Save full stdout/stderr to `evidence/v3/v3-run-health.log`. Exit 0 is expected
    (latest-build may be `unknown` — the site has no Builds history — and that is fine and must be
    recorded as `unknown`, not hidden).
11. Read back `_runner/health/emdash-health-v0.json` from bucket `$TAMDOMA_EMDASH_BACKUP_BUCKET` via
    `wrangler r2 object get --remote --pipe` and save verbatim to `evidence/v3/v3-health-record.json`.
    Read back `_runner/health-heartbeat.json` the same way to `evidence/v3/v3-health-heartbeat.json`.
    The `usage` check's `observed` must contain the real R2 JSON (e.g. `object_count`, `bucket_size`)
    — verify this and quote the field in your report.
12. Cleanup with absence read-backs, saving outputs to `evidence/v3/v3-deletion-readbacks.txt`:
    - `DELETE /accounts/$TAMDOMA_CF_ACCOUNT_ID/workers/scripts/emdash-health-v0` then `GET .../settings` → 404.
    - `wrangler r2 object delete` + `r2 bucket delete emdash-health-v0-emdash-media`; `GET /r2/buckets/emdash-health-v0-emdash-media/objects` → 404.
    - `DELETE /accounts/.../d1/database/<new-id>` → `GET` → 404.
    - `DELETE /accounts/.../storage/kv/namespaces/<new-id>` → `GET` → 404.
    - `r2 object delete` `_runner/backup/emdash-health-v0.json` and `_runner/health/emdash-health-v0.json`
      if backup/health wrote them; read back "key does not exist".
    - Leave `_runner/health-heartbeat.json` written (runner evidence), `sites/` objects, the backup
      bucket, and `emdash-fleet-watch` alone (watch is already deleted; do NOT redeploy it).
    - Revert `wrangler.jsonc` and `deploy.yaml` id edits? NO — leave them pointing at the deleted ids;
      the fixture is dead anyway. Just note it in the report.
13. Write a condensed `evidence/v3/v3-commands.txt` listing every command you ran with exit codes.

## Report back

Condensed: exit codes of deploy/backup/health runs, the `usage` check's observed field verbatim, check
statuses from the record, paths of evidence files written, and anything that deviated from this brief.
If `latest-build` or another check lands `unknown`/`fail`, record it as-is; the deliverable is the
persisted record shape, not all-green.
