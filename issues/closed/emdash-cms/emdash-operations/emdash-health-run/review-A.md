# Review A — emdash-health-run

Base `f8668fbccf057d8eedbd9147899ced04150b92ab`, reviewed head `e621dc04c` (branch `emdash-health-run`, worktree `issues/worktrees/emdash-health-run`, clean). Debate was off (`debate: no`), so no position files exist — expected.

## Verification performed

- Read `plan.md` (12 decisions, 9 criteria), `design.md` (exclusions confirmed: no backup logic, no upgrade/version check, no Time Travel, no notification policies — none appear in the diff), `implementation/report.md`, live evidence under `implementation/evidence/v0–v2`.
- Read every changed file's full content or full diff: all 43 files, ~3000 LOC.
- Checks at reviewed head (run by A during implement sign-off, head unchanged since): `bun test ./.claude/skills/admin-emdash-fleet/test/` 255 pass / 0 fail; `bun run skills:typecheck` rc 0 and the list includes `kit/fleet-watch/*.ts` and every new script; `bun run hooks:parity` 17 pass; `contracts:verify` ok; `extension-selection-flow` 10 pass.
- Live evidence cross-check: `evidence/v2/deletion-readbacks.txt` shows 404s for watch worker, fixture worker/D1/KV/R2/Builds/GitHub; `alert-test-sent.json` carries `ok:true` + message_id; `runner-alert-cron*.txt` show one `runner-health` sent record unchanged across a second cron.
- AREA.md paths: none in this diff. `docs/` has no index entry for this skill (unchanged from base; out of scope).
- Doc pages for changed behavior were opened and read: `phases/health.md`, `phases/watch-install.md`, `phases/alert-test.md`, `phases/schedule-install.md`, `SKILL.md`, fixtures `README.md`.

## Findings

### Fix 1 — `phases/health.md` item 2 documents the wrong sitemap host source

- Source: anyone debugging a sitemap fail before go-live. `health.md` says the sitemap is verified "against `canonical_host`"; `health-site.ts` deliberately sets `canonicalHost = new URL(emdash.site_url).hostname` with a comment explaining the distinction (live fix `260b08924`). Pre-go-live `canonical_host` is the future domain while the sitemap is served on `workers.dev`.
- Consequence: the only written description of the check is wrong about which host's locs are verified; an operator chasing `SITEMAP_HOST_MISMATCH` would look at `canonical_host` while the check uses `site_url`.
- Criterion/gap: doc accuracy for the changed behavior (health checks, criterion 2's documentation).

### Fix 2 — `phases/health.md` item 9 names a GraphQL field that does not exist

- Source: the live schema. Code and fixture correctly use `imagesRequestsAdaptiveGroups` (probed live; `imagesInvocationsAdaptive` is rejected by Cloudflare's schema). The doc still says `imagesInvocationsAdaptive`.
- Consequence: dead pointer to a field name; copying it reproduces the "unknown field" error that live fix `260b08924` already repaired.
- Criterion/gap: doc accuracy for the usage check (criterion 9's documentation).

### Fix 3 — `test/fixtures/health/README.md` keeps a recorded-assumption note the live run already retired

- Source: same live fix `260b08924`. The README says the Images dataset "mirror[s] `workersInvocationsAdaptive`; if the live schema differs, update `health-checks.ts` and this file together" — but the live schema was checked and differs; the code was updated and the note was not.
- Consequence: a future fixture author treats a known-verified field as an open assumption and may "correct" the fixture back to the wrong name.
- Criterion/gap: fixture provenance note no longer matches the recorded live capture.

### Nit 1 — `writeAccountHeartbeat` propagates `RepoRootMissingError` unguarded

Reproduction: a `repo_root` that is deleted between `checkOne` and the heartbeat phase crashes `run-health` before remaining accounts' heartbeats are written (child spawn catches the error; heartbeat spawn does not). Deferred: requires a directory deletion mid-run (~seconds window), no test or live run covers it, and the process exits non-zero which already signals failure. Evidence to promote: a reported crash or a test showing a second account's heartbeat lost.

### Nit 2 — `deliverRunner` hardcodes `attempts: 1` in failed records

Concern: unlike queued sends (which carry `attempts` forward via `recordFailure`), a repeated failing runner send rewrites `_alerts/failed/runner-*.json` with `attempts: 1` each cron. Deferred: runner alerts are never requeued, so the record is informational only; no consequence today. Promote if retry accounting is ever added for runner alerts.

### Nit 3 — alerts are queued before the new health record is written

Concern: if `writeHealthRecord` fails after `writeAlert` calls, the previous record stays, so the same transition alerts again next run. Deferred: the alternative ordering silently drops alerts on record-write failure; fail-loud is the defensible default. Promote only if alert duplication is observed.

## Notes

- Report's "Known limitations" list is accurate; the `FLEET_WATCH_MISSING` local class (not in `FleetHaltCode`) is documented and behaves identically (message carries the code; alert-test.md lists it under Halts).
- `checkOverduePublications` reads `status=published` items only for collections the dashboard already flags (`overdueScheduled > 0`); it widens the observed detail but cannot fire a false alert on a healthy collection — consistent with the dashboard-gate design.
- Alert IDs (`runId`-prefixed) cannot collide within a run and never resend the same stale state.
- Criterion 8 cleanup verified by authenticated read-backs (404/absent), including `_runner/` objects and systemd units; `sites/` and the backup bucket retained as designed.

## Verdict

`fix` — three docs/caption defects; code behavior is verified live for all nine criteria.

Last operation: review-A written; 3 Fixes, 3 Nits.

## 2026-10-02 check.fix (A's repair pass)

Repaired head: `bdc9d771f` (unchanged; this pass produced live evidence only, no code commits).

| Handed item | Evidence |
|---|---|
| B F3 runner-watch final proof | Live re-run performed at reviewed code `e621dc04c` (`deliverRunner` sent-records fix deployed via rerun `run-watch-install`, first cron invocation after 28 min). Aged `_runner/health-heartbeat.json` (finished_at 3 h old, inbox `ops@mdconsultingny.com`) → next cron wrote `_alerts/sent/runner-health-ops@mdconsultingny.com-2026-10-02T16:18:49.346Z.json` `{ok:true, message_id, sent_at 19:40Z}` and `_runner/watch-state.json`; listing polled per-minute across a second cron window showed the same single object, no resend. Cleanup: watch worker DELETE 200 → settings 404; `_runner/{health-heartbeat,watch-state,backup-heartbeat}.json` deleted → "key does not exist" read-back. Saved: `implementation/evidence/v3/runner-watch-final-proof.md` and `runner-dedupe-listing.log`. |
| B F2 live verification | Fixture surface recreated on TAMDOMA (new D1 `cc7bc292…`, KV `e1f46928…`, bucket `emdash-health-v0-emdash-media`, `wrangler deploy` of `emdash-health-v0`), emdash schema migrated, admin token minted, site serving 200. `run-health.ts` run `20261002T210055Z` exited 1: `usage` **pass** with observed `d1 0.00 GiB of 10 GiB; r2 {"object_count":"0","bucket_size":"0 B",…}; images requests last hour 0` — real R2 measurements now persisted; `backup-freshness` fail (backup run record `failed` — `DEPLOYED_COMMIT_UNVERIFIED`: the wrangler deploy lands outside the soft-deleted Build's window, unfixable in this fixture); `sitemap` unknown (`SITEMAP_HOST_MISMATCH`, stale pre-go-live bundle, same as v1); all other checks pass. Persisted record + heartbeat saved: `implementation/evidence/v3/v3-health-record.json`, `v3-health-heartbeat.json`, plus `v3-site-up.txt`, `v3-run-health.log`, `v3-commands.txt`. Cleanup read-backs 404: `v3-deletion-readbacks.txt`. |

No operator actions open. Nothing remains handed to A.
