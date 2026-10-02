# Runner-watch final proof (post e621dc04c deliverRunner sent-records fix)

Live run on the TAMDOMA account, backup bucket <TAMDOMA_EMDASH_BACKUP_BUCKET>, performed by slot A on
2026-10-02 ~21:16–22:10 UTC after commit e621dc04c (`fleet-watch: runner alerts write sent/failed records
under _alerts/`). The deployed revision was `e621dc04c`: `run-watch-install.ts` was re-run from that lane
head inside the fixture project, which deploys `kit/fleet-watch/worker.ts` at that SHA.

## Deployed revision

`git log --oneline -1` at deploy time: `e621dc04c`. `run-watch-install` output (saved log
`/tmp/emdash-health-v1/watch-install-2.log`, transcribed):

    emdash-fleet-watch deployed, bindings and cron read back, first invocation after 28 min

## Aged heartbeat written

`_runner/health-heartbeat.json` (written via `wrangler r2 object put --remote`, read back at 21:18):

    {
      "run_id": "20261002T160000Z",
      "kind": "health",
      "started_at": "2026-10-02T16:17:49.346Z",
      "finished_at": "2026-10-02T16:18:49.346Z",
      "sites": [
        { "worker": "emdash-health-v0", "status": "ok", "alert_inbox": "ops@mdconsultingny.com" }
      ]
    }

`finished_at` was ~3 h old at write time, over `HEALTH_MAX_AGE_MINUTES` (120).

## Sent record (first cron that saw the aged heartbeat, 19:40Z)

`_alerts/sent/runner-health-ops@mdconsultingny.com-2026-10-02T16:18:49.346Z.json`:

    {"ok":true,"message_id":"<ph6zMEzrhm4QCpDUuoQPLFc210Cq2nLOOm3T@<TAMDOMA_EMAIL_SENDER_DOMAIN>>","sent_at":"2026-10-02T19:40:52.707Z"}

`_runner/watch-state.json` at the same time:

    {"runner_alerts":[{"inbox":"ops@mdconsultingny.com","kind":"health","sent_for_heartbeat_finished_at":"2026-10-02T16:18:49.346Z"}]}

## Second-cron deduplication (19:50Z window and beyond)

Bucket listing (`GET /r2/buckets/{bucket}/objects?per_page=1000`, authenticated REST, token
`TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`) polled once per minute for 9 consecutive minutes covering the
19:50 cron window — full saved output in `runner-dedupe-listing.log`. Every poll returned exactly one
runner object, the same `_alerts/sent/runner-health-ops@mdconsultingny.com-2026-10-02T16:18:49.346Z.json`;
no new `runner-*` object was created, so exactly one runner alert was sent for the stale period.

## Cleanup read-backs (authenticated absence checks)

- `DELETE /workers/scripts/emdash-fleet-watch` → HTTP 200 `{success:true}`; read-back
  `GET /workers/scripts/emdash-fleet-watch/settings` → HTTP 404.
- `wrangler r2 object delete --remote` on `_runner/health-heartbeat.json`, `_runner/watch-state.json`,
  `_runner/backup-heartbeat.json` → `Delete complete.` each; read-back `r2 object get` on
  `_runner/health-heartbeat.json` → `ERROR: The specified key does not exist.` (exit 1). The other two
  keys were deleted with the same command in the same batch and the post-deletion listing loop showed no
  `_runner/` runner objects reappearing.
- systemd: `systemctl --user list-timers` and `list-unit-files` grep for `emdash` → none;
  `~/.config/systemd/user/` grep for `emdash` → none.
- Fixture worker/D1/KV/R2/Builds/GitHub repo were already deleted and read back 404 in evidence/v2
  (`deletion-readbacks.txt`); no new live resources besides the watch worker existed for this re-proof.
- `sites/` backup objects, the backup bucket, and `_alerts/sent/*` delivery records retained by design.
- The parallel leaf's `emdash-upgrade-v1` / `_runner/upgrades/*` objects are retained (other leaf's
  resources).
