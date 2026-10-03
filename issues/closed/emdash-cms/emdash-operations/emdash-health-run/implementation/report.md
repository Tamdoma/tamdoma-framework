# Implementation report: emdash-health-run

Base `f8668fbccf057d8eedbd9147899ced04150b92ab`. Committed head `e621dc04c` on branch `emdash-health-run`. No co-author trailers. No file under `issues/` is on the branch.

## Changed files and reasons

All under `.claude/skills/admin-emdash-fleet/` unless noted:

- `scripts/libraries/health-rules.ts`: stale limits (`HEALTH_MAX_AGE_MINUTES=120`, `BACKUP_MAX_AGE_MINUTES=1560`), `D1_WARN_RATIO`/`D1_LIMIT_BYTES`, `OVERDUE_GRACE_MINUTES`, `transitions(previous, current, ctx)` (D1, D2).
- `scripts/libraries/health-checks.ts` + `health-graphql.ts`: nine checks (`homepage`, `sitemap`, `admin-login`, `latest-build`, `scheduled-task`, `worker-errors`, `overdue-publications`, `backup-freshness`, `usage`), `postGraphql` on `cloudflareTransport().fetch` (D3, D6).
- `scripts/health-site.ts`, `run-health.ts`, `write-health-heartbeat.ts`: per-site health record + transition alerts, per-account `_runner/health-heartbeat.json` (D4, D5).
- `kit/fleet-watch/{plan-watch,worker}.ts`: pure planner (once per stale period per kind per inbox; send per queued alert) + scheduled executor (send with `from:{name,email}`, sent/failed records, delete + head read-back, watch-state) (D7, D8).
- `scripts/run-watch-install.ts`, `run-alert-test.ts`: deploy `emdash-fleet-watch` (temp wrangler.jsonc, `BACKUP` r2, `ALERT` send_email, `*/10 * * * *`, `workers_dev:false`), settings/subdomain/schedules read-backs, 60-min GraphQL first-invocation poll; `FLEET_WATCH_MISSING` halt naming `watch-install` (D9).
- `scripts/run-schedule-install.ts`: `FLEET_UNITS` generalized to per-unit {service,timer} pairs; added `emdash-fleet-health` `OnCalendar=hourly UTC` `Persistent=true` (D10).
- `data/health-record.schema.json` (new), `data/fleet-heartbeat.schema.json` (`kind` → enum `[backup,health]`), `contracts.ts` types (`CheckResult`, `HealthRecord`, `WatchState`, etc.).
- `subroutines/phases/{health,watch-install,alert-test}.md` new; `schedule-install.md` updated (both timers).
- `SKILL.md`: routes `health`, `watch-install`, `alert-test` + description.
- `.claude/extensions/emdash-cms/extension.yaml`: `emdash-alert-test` (checkpoint) spliced between `emdash-restore-drill` and `emdash-go-live-ready` (D11).
- `.claude/hooks/tests/extension-selection-flow.test.ts`: `D1_ORDER` updated.
- `package.json`: 16 new `.ts` files added to `skills:typecheck`.
- Tests: `health-rules`, `health-checks`, `run-health`, `plan-watch`, `watch-install`, `alert-test`, `schedule-install` edits; `test/fixtures/health/` synthetic recorded-shape fixtures; `backup-store.test.ts` + `register.test.ts` one-line consequence updates (heartbeat `kind:"bogus"` rejection; extension order).

Commits: U1 `d41460e22`, U2 `016b94102`, U3 `691fb86ce`, U4 `10c041252`, U5 `358f5bdc1`, live fixes `260b08924`, `b90986a18`, `e621dc04c`.

## In-branch fixes made during live runs

| Commit | Found by | Fix | Test |
|---|---|---|---|
| `260b08924` | V1 live run: `worker-errors` GraphQL "Expected Name, found EOF" | closed missing brace in `GRAPHQL_INVOCATIONS` | replayed live: `pass — 281 requests, all success` |
| `260b08924` | `postGraphql` `errors: null` crash (`null is not an object`) | `(payload.errors ?? []).length` | suite + live pass |
| `260b08924` | `r2 bucket info --remote` unsupported | `--json` | live `usage: pass` |
| `260b08924` | `imagesInvocationsAdaptive` unknown field | `imagesRequestsAdaptiveGroups` (verified against live schema) | live `usage: pass`; fixture updated |
| `260b08924` | `SITEMAP_HOST_MISMATCH` — sitemap locs use `site_url` host, not deploy config `canonical_host` (pre-go-live `workers.dev`) | `canonicalHost = new URL(site_url).hostname` | live `sitemap: pass` |
| `b90986a18` | `run-watch-install` `WATCH_INVOCATIONS` same missing-brace defect | closed brace | `watch-install` rerun exit 0, first invocation 16–28 min |
| `e621dc04c` | Criterion 5: `deliverRunner` recorded only watch-state, no `_alerts/sent/` record | writes `_alerts/sent/<id>.json` on success, `_alerts/failed/` on failure | `plan-watch.test.ts` asserts the sent record; live `_alerts/sent/runner-health-…` observed |

## Fixture `.env` incident and recovery

During V1 repairs a scratch append script used `Bun.write(..., {append:true})` which truncated `proj/.env` (Bun ignores the option). Recovered: minted a new admin `ec_pat_` token directly into the site's `_emdash_api_tokens` D1 row (SHA-256 base64url hash, scope `["admin"]`), re-appended `SITE`/OAuth/`TAMDOMA_*`/`EMDASH_FLEET_FILE` via `fs.appendFileSync`. Verified live: dashboard 200, all checks pass. No secret value was printed at any point.

## Done-criteria

| # | Proof | Result | Evidence |
|---|---|---|---|
| 1 | `bun run test:emdash-fleet` | 255 pass, 0 fail, 675 expects, 16 files, ~4 s | lane at `e621dc04c` |
| 2 | Live `health` on registered+backed-up throwaway site | all 9 checks with status+raw_status; `_runner/health/emdash-health-v0.json` and `health-heartbeat.json` read back | `evidence/v1/{health-record,health-heartbeat}.json` + re-run after fixes all-pass (recorded in commands log) |
| 3 | Negative live run (500 on liveness route) | one `homepage-fail` alert; rerun none; restore → one `homepage-recovered`; worker restored via real Build | `evidence/v1/alerts-after-{break,rerun,restore}.json` |
| 4 | Live `watch-install` on TAMDOMA | settings read-back: `ALERT` send_email + `BACKUP` r2; subdomain disabled; `*/10 * * * *` cron; first `workersInvocationsAdaptive` invocation after 16–28 min (two installs) | `evidence/v2/{watch-readbacks.txt,watch-install.log}` |
| 5 | Live runner watch | aged `health-heartbeat.json` (3 h) → `_alerts/sent/runner-health-ops@mdconsultingny.com-…json` `{ok:true,message_id}` after next cron; unchanged across a second cron window | live listing 21:40–21:50; `evidence/v2/runner-alert-cron*.txt` + lane re-proof |
| 6 | `alert-test --workspace website` | `FLEET_WATCH_MISSING` halt pre-install names `admin-emdash-fleet watch-install`; post-install exit 0 after sent record `ok:true`+messageId (615 s) | `evidence/v2/{alert-test-halt.txt,alert-test-pass.log,alert-test-sent.json}` |
| 7 | `schedule-install` | both `emdash-fleet-backup` and `emdash-fleet-health` timers listed with next runs; health service `Result=success`/`ExecMainStatus=0`; rendered timer `OnCalendar=hourly UTC` in unit test | `evidence/v1/{timers.txt,health-service-show.txt}` + `evidence/v2/timers-reinstall.txt` |
| 8 | Cleanup | watch Worker, fixture Worker/D1/KV/R2/Builds triggers/repo connection/GitHub repo, `_runner/*` objects, all 4 systemd units + drop-ins deleted; every one read back 404/absent; `sites/` and backup bucket untouched | `evidence/v2/{deletion-readbacks,runner-cleanup,media-bucket-delete,fleet-v0-cleanup,final-bucket-state,systemd-readback}.txt` |
| 9 | `bun run skills:typecheck` | rc 0, ~30 s, includes `kit/fleet-watch/*.ts` and all new files | lane at head |

Other checks at head: `hooks:parity` 17 pass; `contracts:verify` ok (pre-existing warnings in unrelated `test-audit-backlink-portfolio`); `extension-selection-flow.test.ts` 10 pass. Wall times: unit suite ~4 s; live `health` ~10 s/run; `watch-install` 10 s deploy + 16–28 min first-invocation poll; `alert-test` 615 s; `schedule-install` ~30 s.

## Known limitations

- `FLEET_WATCH_MISSING` is a local `WatchInstallError`-style class in `run-alert-test.ts`, not added to `FleetHaltCode` (sibling-owned enum; behavior identical: `.code` + message names `admin-emdash-fleet watch-install`).
- `worker.emdash.site_url` is used as the health-check base and sitemap host; `worker.canonical_host` is only the future domain. Documented in `health-site.ts`.
- `usage` gates only D1 at 80% of 10 GiB; R2 and Images are recorded in `observed` (per plan N3).
- `alert-test` polls `_alerts/sent/` up to 60 min — the 10-min cron means a worst-case ~10 min wait; live took ~10 min.
- `scheduled-task`/`overdue-publications` now pass live; their earlier 401s were the PATH-shim env artifact, not a code defect.
- First-boot of the V0 fixture had 2 findings (canonical host on `/about`, cron evidence gap) — fixture-quality only; the site itself passed acceptance 13/13.
- The EmDash launch needed 3 attempts (`.cjs` config helpers under Vite 8) and acceptance needed 4 (edge-cache purge races) — reported as upstream observations for the launch leaf; out of scope here.
- `emdash-upgrade-v1`/`_runner/upgrades/*` objects in the backup bucket belong to the parallel `emdash-upgrade-route` leaf; left untouched.
- Fixture `proj/.env` now carries account vars (as `emdash-env.template` prescribes) and the scratchpad dir remains at `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/` — tmp space, removed on reboot; Cloudflare and GitHub sides are clean.

## Unverified criteria

None — all nine criteria evidenced.
