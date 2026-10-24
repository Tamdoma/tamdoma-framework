# Cause and proof of the silent fleet-watch cron

## Question

Q1. Should the leaf change `worker.ts` to a default-only entry (helpers moved to a module, as the reporter's patch did) without first reproducing the failure, or should the door first reproduce the as-shipped kit live and let the observed cause set the leaf's change?

Q2. What observation proves the leaf done: the existing `run-watch-install.ts` first-invocation poll on the leaf head, plus one queued alert delivered by a scheduled run, or something stronger?

### Carries

- Shared opening map C5 (A,B): cause unproven; reproduce as shipped first, then fix the actual cause; proof deploys as shipped, observes a real scheduled invocation (installer waits up to 60 min, propagation up to 15 min), one scoped test alert to the operator's inbox, cleanup with absence reads. B rebuttal: no disagreement on C5.
- X3 (B rebuttal R6): no implementation dependency established between charts.
- Autopilot: lifecycle route; a mutating or paid proof waits for the operator's grant approval.
- Related: closed leaf `issues/closed/emdash-cms/emdash-operations/emdash-health-run`.

## Findings

Merged notes: [slots/cause-and-proof-merged.md](../slots/cause-and-proof-merged.md), B notes [cause-and-proof-B.md](../slots/cause-and-proof-B.md), B rebuttal [cause-and-proof-rebuttal-B.md](../slots/cause-and-proof-rebuttal-B.md).

- better-than-training, `git show b90986a18:.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts`, read 2026-10-19: the 2026-10-02 proof revision exported `WatchEnv`, `buildSend`, `runWatch` and the default handler, the same surface #300 blames (A,B).
- better-than-training, `issues/closed/emdash-cms/emdash-operations/emdash-health-run/implementation/evidence/v2/commands.txt` criteria 4-6, read 2026-10-19: with those exports the installer saw a first invocation after 16 min and cron ticks delivered queued and runner alerts (A,B). This contradicts the reported cause without disproving the incident.
- practitioner + better-than-training, Kenton Varda "JavaScript-native RPC" and Cloudflare named-entrypoint, scheduled-handler and cron-trigger docs, read 2026-10-19 by B: named entrypoints are classes; nothing says plain function exports suppress cron; cron changes can take 15 min to propagate (B).
- better-than-training, `run-watch-install.ts` `renderWatchConfig` and `main`: compatibility date is stamped with the deploy day and `nodejs_compat`, so 10-02 and the consumer's deploy ran different dates (A,B). The Worker name `emdash-fleet-watch` is hard-coded (B).
- better-than-training, `run-watch-install.ts` `WATCH_INVOCATIONS`: the poll sums requests by script name and time only (A,B). B rebuttal D-b: `workers_dev: false` does not exclude service-binding calls, so scheduled provenance must be read, not assumed. A accepts.
- Measured by B 2026-10-19, Bun 1.4.3: plan-watch, watch-install and alert-test suites pass 29/29; they mock dispatch.
- A could not read `.env` names (deny rule), so whether `emdash-fleet-watch` already exists in the account is unread; it is the first step of the granted probe.

### Grant requested (approved 2026-10-20)

- approved: operator, 2026-10-20, answer "approve all." in door pane wA:pMT, after the plain-language summary of this grant (A session 40998426-461f-4e0e-9e7f-618126f14e3c)
- principal: door A (claude, pane wA:pMT) on the operator's machine.
- account: Cloudflare `tamdoma-primary` (`cf_account_id_env: TAMDOMA_CF_ACCOUNT_ID`), credential `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` held in the framework repo `.env`; sender domain from `TAMDOMA_EMAIL_SENDER_DOMAIN`.
- targets: Worker `emdash-fleet-watch` only when the first read shows it absent; one disposable R2 bucket `fleet-watch-proof-20261019` bound as `BACKUP`; one recipient inbox, ops@mdconsultingny.com (the 2026-10-02 inbox) unless the operator names another.
- operations: read the Worker list; run `run-watch-install.ts` as shipped at current main from a scratch fixture project; put one queued alert `_alerts/<fresh id>.json`; read `_alerts/` and `_alerts/sent/`; read Cloudflare's scheduled-event record for the Worker; if baseline shows no scheduled event within 60 min, one candidate deploy of a scratch default-only `worker.ts` with the same date, flags and bindings, and at most one revert deploy; cleanup.
- effects: one Worker with a `*/10` cron live for at most 3 x 75 min, no public route (`workers_dev: false`), at most one alert email per deploy to one inbox, no DNS, no retention; billing within the account's existing Workers and R2 plan, no recorded figure.
- cleanup: delete Worker `emdash-fleet-watch` (schedules go with it), delete every object in the proof bucket, delete the bucket, then authenticated reads showing Worker 404 and bucket 404, same credential.
- stop line: if `emdash-fleet-watch` already exists, or the bucket name is taken, stop before any write and report; never touch production buckets or fleet heartbeats.
- lifetime: until this chart hands off or 2026-10-26.

### Baseline reproduction run (2026-10-20, A session eb6e6752)

- fixture: scratch project (deploy-accounts.yaml copied from the framework repo, emdash `deploy.yaml` from `dev-build-emdash/test/fixtures/upgrade`, wrangler 4.143.1 = `wrangler-emdash-version.txt` pin), `bun --env-file=<framework .env>` with `TAMDOMA_EMDASH_BACKUP_BUCKET=fleet-watch-proof-20261019`; framework main `7f3874862`, Bun 1.4.3. Env presence printed names only, all present.
- stop-line reads: `GET /workers/scripts` 200, `emdash-fleet-watch` absent (34 scripts); `GET /r2/buckets/fleet-watch-proof-20261019` 404. Proceeded.
- created: bucket `fleet-watch-proof-20261019` (200, 05:54:15Z); queued `_alerts/c5-baseline-20261020T055415Z.json` to ops@mdconsultingny.com.
- deploy: `run-watch-install.ts --workspace website` as shipped, started 05:54:21Z; deployment `9fa6cb4b-6730-472d-93be-b2f9144b62d0` (version `72d0c79f-eb1f-42f9-91f4-e65ede36f50d`, wrangler upload) 05:54:26Z; schedules read-back `*/10 * * * *` created 05:54:29Z.
- result: the as-shipped Worker (named exports `WatchEnv`, `buildSend`, `runWatch` beside `export default`) ran its cron. `_alerts/sent/c5-baseline-20261020T055415Z.json` = `ok:true`, message id `<imSZcShcvP1jZIEXqx7QWG3GN2KIU3PPv5eL@sendemail.tamdoma.ai>`, `sent_at` 06:10:31Z (the 06:10 tick; the 06:00 tick, 6 min after deploy, did not run it, inside Cloudflare's documented propagation delay); queued key deleted (read 404 at 06:11Z); no manual invocation, `workers_dev: false`, no route. Analytics read at 06:12Z: `workersInvocationsScheduled` and `workersInvocationsAdaptive` both empty (dataset lag), reread pending.
- analytics reread 06:22Z: `workersInvocationsAdaptive` one success each at 06:10:00Z and 06:20:00Z; `workersInvocationsScheduled` still empty with no error. Limit: scheduled provenance is inferred from cron-aligned minutes on a Worker with no route and `workers_dev: false`, not read from the scheduled dataset.
- installer: `run-watch-install.ts` never returned. From about 06:13Z the account showed the invocation via the installer's exact `WATCH_INVOCATIONS` query (run separately, `sum.requests` 1), but the process sat idle on one established socket to Cloudflare with no new connections for over 10 min, so its 60-min poll budget could not fire. Stopped by A at 06:24:03Z (exit 143). Observation: a GraphQL poll request without a timeout can hang the installer; not this chart's scope.
- cleanup 06:24Z, same credential: `DELETE /workers/scripts/emdash-fleet-watch?force=true` 200; deleted `_alerts/sent/c5-baseline-20261020T055415Z.json`; object list empty; `DELETE /r2/buckets/fleet-watch-proof-20261019` 200. Read-back: Worker settings 404 (code 10007), bucket 404 (code 10006), Worker list shows `emdash-fleet-watch` absent. No candidate or revert deploy was needed. Inbox receipt not read (grant made it optional; provider acceptance recorded).

## Taken

A's pick under autopilot, 2026-10-19 (not operator words).

- Q1: reproduce the as-shipped kit live before choosing the change (A,B). The 2026-10-02 run fired cron with the same exports, so shipping the reporter's patch unproven risks fixing a non-cause while alerts stay silent. If baseline shows no scheduled event, the candidate is default-only `worker.ts` with helpers in a module, compared under identical settings. If baseline fires, #300 is recorded as not reproduced and the reporter is asked for the failing deploy's compatibility date, wrangler version and cron event history (B Q3) before any leaf. Rejected: ship the patch now (redeploy alone proves nothing about exports); dismiss on old evidence (versions and dates differ).
- Q2: done proof is the existing `run-watch-install.ts` deploy on the leaf head, a Cloudflare scheduled-event record for `emdash-fleet-watch` inside the post-deploy window (B D-b accepted: provenance read, not assumed), and one fresh queued alert moved to `_alerts/sent/` with `ok:true` and a message id by that tick, on an exclusive fixture with no manual invocation. Deployment attribution may come from the deployment record plus the exclusive window (B M1). Rejected: poll count alone; local simulation or trigger read-back; multi-hour soak.
- Standing dissent B (D-a): B requires confirmed receipt in the inbox. A rejects it because the defect is dispatch, provider acceptance is the bar the send path already records, and inbox reading adds an operator step to every live run.
