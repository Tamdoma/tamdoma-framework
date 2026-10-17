# Shared-contracts capture run report

Run of the approved Wrangler capture (capture-plan.md Taken 1a-3a plus approval and grant, stub-recordings.md Taken 1a-5a). Operator approval: 2026-10-16, "1a, approved, the token is in env".

- Started 2026-10-16T11:48:58+02:00. Final cleanup sweep 12:25:44+02:00. Wall time about 37 min, then sanitize and this report.
- Cases: 49 recorded. 47 planned (P1 9, P2 6, P3 32) plus 2 escalations (F4, F5).
- Reproduced: F1, F2, F3, F6. Not reproduced: F4, F5 (each escalated once, observed answer recorded).
- Cleanup: every created resource deleted with an authenticated read-back. Final sweep of `probe-` and the run prefix over Workers, D1, R2 and KV is empty. No leftover IDs.
- Nothing committed. The restricted token still exists. The operator revokes it.

## Recordings

Root: `issues/chart/shared-contracts/recordings/`

- `dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/` (9 cases)
- `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/` (6 cases)
- `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/` (34 cases)

Each case folder holds case.json, stdout.txt, stderr.txt and meta.json. A `files/` folder exists only when the command wrote a file (case.json `files_written` lists them).

Sanitizing: one format-preserving replacement map per run over every stream and written file, after the production `redact()`. Leak check over all 203 recorded files found 0 account IDs, token IDs, user IDs, account names, workers.dev subdomains, token values, home paths, user names, scratch paths and unmapped emails. Raw output was deleted after the check.

## Permission checks (read-only, before any write)

| Check | Identity | Result |
|---|---|---|
| Pages resolver (`cf_hosting_pool` entry `capture-tamdoma-primary`) | full | same account and token as the registry |
| Token verify, `/user/tokens/verify` | full | 200, active |
| Token verify, `/user/tokens/verify` | restricted | 200, active |
| Token verify, `/accounts/<id>/tokens/verify` | both | 401 (both tokens are user-owned) |
| Workers scripts list | full | 200 |
| Workers subdomain read | full | 200 |
| D1 list | full | 200 |
| KV list | full | 200 |
| R2 list | full | 200 |
| KV list | restricted | 401, code 10000 (expected) |
| Workers scripts list | restricted | 401, code 10000 |
| Restricted token detail, `GET /user/tokens/<id>` | full | 403, code 9109 (scope unreadable) |
| `/user` | full | 403 |
| Baseline sweep, `probe-` and run prefix | full | no resources |

The KV 10000 case re-verified the restricted token active at `/user/tokens/verify` right before it ran (200).

## Cases

Argv paths under the capture scratch root show as `<scratch>/`. The F column marks plan failure cases only. Recording paths are relative to the skill's `data/recordings/` folder.

| Case | Argv | Scenario | Exit | F | Recording |
|---|---|---|---|---|---|
| p1-version | `wrangler --version` | pinned binary first on PATH; env PATH only (assertWranglerVersion) | 0 |  | wrangler-4.54.0/p1-version/ |
| p1-whoami-json | `wrangler whoami --json` | F1: preflight identity read with --json at 4.54.0 | 1 | F1 yes | wrangler-4.54.0/p1-whoami-json/ |
| p1-deployments-status-absent | `wrangler deployments status --name probe-20261016-c1-pages --json` | no deployment: the Worker does not exist yet | 1 |  | wrangler-4.54.0/p1-deployments-status-absent/ |
| p1-deploy-first | `wrangler deploy --config <scratch>/fixtures/pages/wrangler.jsonc` | first deploy of a static-assets Worker on workers.dev, no routes | 0 |  | wrangler-4.54.0/p1-deploy-first/ |
| p1-versions-upload | `wrangler versions upload --config <scratch>/fixtures/pages/wrangler.jsonc --tag 7a14e99a-bd99-45bd-a3ea-7b65e5f08efb --message 7a14e99a-bd99-45bd-a3ea-7b65e5f08efb` | existing Worker, changed static content, attempt id as tag and message | 0 |  | wrangler-4.54.0/p1-versions-upload/ |
| p1-versions-deploy | `wrangler versions deploy 1b473161-d513-4ea6-9eac-b33bae0b8ea8@100% --name probe-20261016-c1-pages --yes --message 7a14e99a-bd99-45bd-a3ea-7b65e5f08efb` | activate the uploaded version at 100% | 0 |  | wrangler-4.54.0/p1-versions-deploy/ |
| p1-deployments-status-deployed | `wrangler deployments status --name probe-20261016-c1-pages --json` | deployed: the uploaded version is active at 100% | 0 |  | wrangler-4.54.0/p1-deployments-status-deployed/ |
| p1-versions-view | `wrangler versions view 1b473161-d513-4ea6-9eac-b33bae0b8ea8 --name probe-20261016-c1-pages --json` | uploaded version with the attempt tag | 0 |  | wrangler-4.54.0/p1-versions-view/ |
| p1-deploy-existing | `wrangler deploy --config <scratch>/fixtures/pages/wrangler.jsonc` | deploy over an existing Worker (shutdown-core.ts:212 shape) | 0 |  | wrangler-4.54.0/p1-deploy-existing/ |
| p2-version | `wrangler --version` | project-local binary (assertWranglerVersion), no env override | 0 |  | wrangler-4.143.1/standard/p2-version/ |
| p2-r2-bucket-create | `wrangler r2 bucket create probe-20261016-c1-std-uploads` | bring-up uploads bucket does not exist yet | 0 |  | wrangler-4.143.1/standard/p2-r2-bucket-create/ |
| p2-r2-lifecycle-list-empty | `wrangler r2 bucket lifecycle list probe-20261016-c1-std-uploads` | new bucket, no lifecycle rule added yet | 0 |  | wrangler-4.143.1/standard/p2-r2-lifecycle-list-empty/ |
| p2-r2-lifecycle-add | `wrangler r2 bucket lifecycle add probe-20261016-c1-std-uploads expire-30d --expire-days 30 --force` | upload retention rule, 30 days, no prefix (kit/upload-settings.json retentionDays) | 0 |  | wrangler-4.143.1/standard/p2-r2-lifecycle-add/ |
| p2-r2-lifecycle-list-configured | `wrangler r2 bucket lifecycle list probe-20261016-c1-std-uploads` | rule expire-30d present | 0 |  | wrangler-4.143.1/standard/p2-r2-lifecycle-list-configured/ |
| p2-deploy-config | `wrangler deploy --config <scratch>/pins/standard-4.143.1/wrangler.jsonc` | bring-up first deploy of a static-assets Worker, no routes, workers_dev unset (default) | 0 |  | wrangler-4.143.1/standard/p2-deploy-config/ |
| p3-r2-object-delete-locked | `wrangler r2 object delete probe-20261016-c1-backup-locked-2/sites/probe-20261016-c1-site/lock-proof.txt --remote` | F6: delete of an object under a 600 s Age lock on sites/ (lock set via the API) | 0 | F6 yes | wrangler-4.143.1/emdash/p3-r2-object-delete-locked/ |
| p3-version | `wrangler --version` | project-local binary (assertWranglerVersion), no env override | 0 |  | wrangler-4.143.1/emdash/p3-version/ |
| p3-r2-object-get-locked | `wrangler r2 object get probe-20261016-c1-backup-locked-2/sites/probe-20261016-c1-site/lock-proof.txt --file <scratch>/fixtures/emdash/lock/readback/readback.txt --remote` | F6: the object survived the locked delete | 0 | F6 yes | wrangler-4.143.1/emdash/p3-r2-object-get-locked/ |
| p3-d1-create | `wrangler d1 create probe-20261016-c1-db` | new database, EmDash template wrangler.jsonc in cwd | 0 |  | wrangler-4.143.1/emdash/p3-d1-create/ |
| p3-d1-execute-ordered | `wrangler d1 execute probe-20261016-c1-db --remote --file <scratch>/fixtures/emdash/sql/ordered.sql --yes` | parent table before child, foreign key declared, then index | 0 |  | wrangler-4.143.1/emdash/p3-d1-execute-ordered/ |
| p3-d1-time-travel-info | `wrangler d1 time-travel info probe-20261016-c1-db --json` | seeded database | 0 |  | wrangler-4.143.1/emdash/p3-d1-time-travel-info/ |
| p3-d1-export | `wrangler d1 export probe-20261016-c1-db --remote --output <scratch>/fixtures/emdash/exports/da.sql` | ordinary tables (F2 success control), output file written | 0 |  | wrangler-4.143.1/emdash/p3-d1-export/ |
| p3-d1-export-fts5 | `wrangler d1 export probe-20261016-c1-db-fts --remote --output <scratch>/fixtures/emdash/exports/db-fts.sql` | F2: database holds the FTS5 virtual table _emdash_fts_blog | 1 | F2 yes | wrangler-4.143.1/emdash/p3-d1-export-fts5/ |
| p3-d1-execute-fk-order | `wrangler d1 execute probe-20261016-c1-db-fk --remote --file <scratch>/fixtures/emdash/sql/fk-order.sql --yes` | F5: export-shaped file inserts into media before media_folders exists (folder_id NULL) | 1 | F5 no | wrangler-4.143.1/emdash/p3-d1-execute-fk-order/ |
| p3-d1-execute-fk-order-escalated | `wrangler d1 execute probe-20261016-c1-db-fk2 --remote --file <scratch>/fixtures/emdash/sql/fk-order-escalated.sql --yes` | F5 escalation: export-shaped file with more tables and rows, media before media_folders, indexes and a trigger | 1 | F5 no | wrangler-4.143.1/emdash/p3-d1-execute-fk-order-escalated/ |
| p3-kv-create | `wrangler kv namespace create probe-20261016-c1-session` | full identity, EmDash template wrangler.jsonc in cwd | 0 |  | wrangler-4.143.1/emdash/p3-kv-create/ |
| p3-kv-create-denied | `wrangler kv namespace create probe-20261016-c1-session-denied` | F3: valid restricted token without Workers KV Storage Edit | 1 | F3 yes | wrangler-4.143.1/emdash/p3-kv-create-denied/ |
| p3-r2-bucket-create | `wrangler r2 bucket create probe-20261016-c1-media` | new media bucket | 0 |  | wrangler-4.143.1/emdash/p3-r2-bucket-create/ |
| p3-r2-object-put | `wrangler r2 object put probe-20261016-c1-media/media/probe-object.txt --file <scratch>/fixtures/emdash/r2/probe-object.txt --remote` | small synthetic object | 0 |  | wrangler-4.143.1/emdash/p3-r2-object-put/ |
| p3-r2-bucket-info | `wrangler r2 bucket info probe-20261016-c1-media --json` | bucket with one object | 0 |  | wrangler-4.143.1/emdash/p3-r2-bucket-info/ |
| p3-r2-object-get | `wrangler r2 object get probe-20261016-c1-media/media/probe-object.txt --file <scratch>/fixtures/emdash/r2/get/object --remote` | existing object, file written | 0 |  | wrangler-4.143.1/emdash/p3-r2-object-get/ |
| p3-r2-object-delete | `wrangler r2 object delete probe-20261016-c1-media/media/probe-object.txt --remote` | unlocked object (F6 delete-success control) | 0 |  | wrangler-4.143.1/emdash/p3-r2-object-delete/ |
| p3-r2-object-get-absent | `wrangler r2 object get probe-20261016-c1-media/media/probe-object.txt --file <scratch>/fixtures/emdash/r2/get-absent/readback --remote` | object absent (objectAbsent read-back, run-restore-drill.ts:111) | 1 |  | wrangler-4.143.1/emdash/p3-r2-object-get-absent/ |
| p3-r2-lock-list-empty | `wrangler r2 bucket lock list probe-20261016-c1-backup-rules` | new bucket, no lock rule | 0 |  | wrangler-4.143.1/emdash/p3-r2-lock-list-empty/ |
| p3-r2-lock-add | `wrangler r2 bucket lock add probe-20261016-c1-backup-rules backups-30d sites/ --retention-days 30` | production 30-day sites/ lock on an empty probe bucket, removed at once | 0 |  | wrangler-4.143.1/emdash/p3-r2-lock-add/ |
| p3-r2-lock-list-configured | `wrangler r2 bucket lock list probe-20261016-c1-backup-rules` | rule backups-30d present | 0 |  | wrangler-4.143.1/emdash/p3-r2-lock-list-configured/ |
| p3-r2-lifecycle-list-empty | `wrangler r2 bucket lifecycle list probe-20261016-c1-backup-rules` | new bucket, no rule added yet | 0 |  | wrangler-4.143.1/emdash/p3-r2-lifecycle-list-empty/ |
| p3-r2-lifecycle-add | `wrangler r2 bucket lifecycle add probe-20261016-c1-backup-rules expire-31d sites/ --expire-days 31 --force` | backup expiry rule, 31 days on sites/ | 0 |  | wrangler-4.143.1/emdash/p3-r2-lifecycle-add/ |
| p3-r2-lifecycle-list-configured | `wrangler r2 bucket lifecycle list probe-20261016-c1-backup-rules` | rule expire-31d present | 0 |  | wrangler-4.143.1/emdash/p3-r2-lifecycle-list-configured/ |
| p3-deploy-dry-run | `wrangler deploy --dry-run --outdir <scratch>/fixtures/emdash/emdash-dry-run-mEJY5b` | EmDash-shaped project, bundle written to outdir | 0 |  | wrangler-4.143.1/emdash/p3-deploy-dry-run/ |
| p3-deploy | `wrangler deploy` | EmDash-shaped project, every binding id set (F4 success control) | 0 |  | wrangler-4.143.1/emdash/p3-deploy/ |
| p3-secret-put | `wrangler secret put EMDASH_OAUTH_GITHUB_CLIENT_ID` | secret value piped on stdin (wrangler-runner.ts secretPut) | 0 |  | wrangler-4.143.1/emdash/p3-secret-put/ |
| p3-deploy-missing-session | `wrangler deploy` | F4: first deploy, generated config binds SESSION without an id, spawned piped | 0 | F4 no | wrangler-4.143.1/emdash/p3-deploy-missing-session/ |
| p3-deploy-missing-session-escalated | `wrangler deploy` | F4 escalation: same SESSION-without-id config against the Worker that now exists (placeholder established) | 0 | F4 no | wrangler-4.143.1/emdash/p3-deploy-missing-session-escalated/ |
| p3-deploy-config-watch | `wrangler deploy --config <scratch>/fixtures/emdash/watch-ElTy5l/wrangler.jsonc` | watch-shaped config in a temp dir, workers_dev false | 0 |  | wrangler-4.143.1/emdash/p3-deploy-config-watch/ |
| p3-worker-delete | `wrangler delete --name probe-20261016-c1-emdash --force` | existing Worker | 0 |  | wrangler-4.143.1/emdash/p3-worker-delete/ |
| p3-kv-delete | `wrangler kv namespace delete --namespace-id cb46c0c296c54ad0b28738c98fe49b48 -y` | existing namespace | 0 |  | wrangler-4.143.1/emdash/p3-kv-delete/ |
| p3-d1-delete | `wrangler d1 delete probe-20261016-c1-db -y` | existing database | 0 |  | wrangler-4.143.1/emdash/p3-d1-delete/ |
| p3-r2-bucket-delete | `wrangler r2 bucket delete probe-20261016-c1-media` | empty bucket | 0 |  | wrangler-4.143.1/emdash/p3-r2-bucket-delete/ |

Failure-case results:

- F1: `whoami --json` at 4.54.0 refuses with "Unknown argument: json".
- F2: `d1 export` refuses with "cannot export databases with virtual tables (like FTS5)". The seeded database had num_tables 7.
- F3: `kv namespace create` with the restricted token answers "Authentication error [code: 10000]". No namespace was created.
- F4: not reproduced. On a fresh Worker, Wrangler 4.143.1 printed "The following bindings need to be provisioned: env.SESSION", auto-created KV `probe-20261016-c1-emdash-nosession-session` and deployed with exit 0, with no prompt. The escalation against the existing Worker used "SESSION (inherited)" and exited 0 (deployments 1 to 2).
- F5: not reproduced as `D1_RESET_DO`. Both the minimal and the escalated file exit 1 with "no such table: main.media_folders: SQLITE_ERROR".
- F6: the delete under a 600 s Age lock printed "Delete complete." with exit 0. The object was still present afterwards: Wrangler get exit 0 with the same bytes, and an authenticated REST read found it.

## Created resources and cleanup read-backs

| Kind | Name | ID | Created by | Read-back |
|---|---|---|---|---|
| Worker | probe-20261016-c1-pages | | p1-deploy-first | scripts list (200) no longer lists it after 1 s |
| R2 bucket | probe-20261016-c1-std-uploads | | p2-r2-bucket-create | bucket list (200) no longer lists it after 0 s |
| Worker | probe-20261016-c1-std | | p2-deploy-config | scripts list (200) no longer lists it after 1 s |
| R2 bucket | probe-20261016-c1-backup-locked | | setup (run-setup.ts:77 argv) | REST DELETE 200, bucket list (200) does not list it after 0 s |
| R2 lock rule | probe-age-600s in backup-locked | | lock API PUT | lock API GET (200) no longer lists it after 0 s |
| R2 object | sites/probe-20261016-c1-site/lock-proof.txt in backup-locked | | setup (run-setup.ts:52 argv) | REST DELETE 200, object GET 404 after 0 s |
| R2 bucket | probe-20261016-c1-backup-locked-2 | | setup (run-setup.ts:77 argv) | REST DELETE 200, bucket list (200) does not list it after 0 s |
| R2 lock rule | probe-age-600s in backup-locked-2 | | lock API PUT | lock API GET (200) no longer lists it after 0 s |
| R2 object | sites/probe-20261016-c1-site/lock-proof.txt in backup-locked-2 | | setup (run-setup.ts:52 argv) | REST DELETE 200, object GET 404 after 0 s |
| D1 | probe-20261016-c1-db | fe2a22fc-31ce-4ed6-8b3a-81c620214da0 | p3-d1-create | D1 list (200) no longer lists it after 0 s |
| D1 | probe-20261016-c1-db-fts | 16e9306d-f0bf-4862-ab15-a0ca3d66740e | setup for p3-d1-export-fts5 | REST DELETE 200, D1 list (200) does not list it after 0 s |
| D1 | probe-20261016-c1-db-fk | ddfa80da-1e2f-4837-a213-c79cb1a4f857 | setup for p3-d1-execute-fk-order | REST DELETE 200, D1 list (200) does not list it after 0 s |
| D1 | probe-20261016-c1-db-fk2 | 97c7ffaf-9fe8-40bf-9a99-7b71ca4b556d | setup for the F5 escalation | REST DELETE 200, D1 list (200) does not list it after 0 s |
| KV | probe-20261016-c1-session | cb46c0c296c54ad0b28738c98fe49b48 | p3-kv-create | KV list (200) no longer lists it after 0 s |
| KV | probe-20261016-c1-session-denied | | p3-kv-create-denied | never created: full-identity KV list shows no namespace with this title |
| R2 bucket | probe-20261016-c1-media | | p3-r2-bucket-create | bucket list (200) no longer lists it after 0 s |
| R2 object | media/probe-object.txt in media | | p3-r2-object-put | REST object GET 404 after 0 s |
| R2 bucket | probe-20261016-c1-backup-rules | | setup (run-setup.ts:77 argv) | REST DELETE 200, bucket list (200) does not list it after 0 s |
| R2 lock rule | backups-30d in backup-rules | | p3-r2-lock-add | lock API GET no longer lists it after 2 s |
| Worker | probe-20261016-c1-emdash | | p3-deploy | scripts list (200) no longer lists it after 1 s |
| Worker | probe-20261016-c1-emdash-nosession | | p3-deploy-missing-session | REST DELETE 200, scripts list (200) does not list it after 1 s |
| KV | probe-20261016-c1-emdash-nosession-session | edc536bb02f34c288009d34709287c27 | Wrangler auto-provisioning in p3-deploy-missing-session | REST DELETE 200, KV list (200) does not list it after 0 s |
| Worker | probe-20261016-c1-watch | | p3-deploy-config-watch | REST DELETE 200, scripts list (200) does not list it after 1 s |

Cleanup waited out both 600 s locks (418 s and 50 s left), removed the lock rules, then deleted the objects and buckets.

Grant use: Workers 5 of 8 (workers.dev only, no routes or custom domains), D1 4 of 8, R2 buckets 5 of 6, KV 2 of 4, objects 3 of 10.

## Outside the plan

Deviations:

- X1. The fork-scratch hook blocked writes under `scratchpad/sc-capture/`. All scripts and scratch state live in `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/a5dd9d94d303de481/` instead.
- X2. Both tokens are user-owned. The plan names `/accounts/<id>/tokens/verify`, which answers 401 for them. Activity was verified at `/user/tokens/verify` instead.
- X3. The restricted token's scope is unreadable (403, code 9109). It also gets 10000 on the Workers scripts list, so F3 shows a valid token denied on KV, not a token that lacks only KV Storage Edit.
- X4. Two P3 crashes in the capture script, each fixed and resumed. The first crash came after the locked delete in bucket `backup-locked`, and that delete's raw output was lost (the object survived it too). The F6 lock cases were re-run on a second bucket `backup-locked-2`, which took one extra R2 bucket. The second crash lost only the first locked get. It was re-run under the same lock 69 s after the put.
- X5. The P1 recordings were re-sanitized at the end with the complete run map. The first pass had mapped the versions-view `author_id` and email incompletely.
- X6. The capture scripts add a 300 s spawn timeout that production runners lack. No case came near it (longest 11.85 s).
- X7. Not captured by design: go-live custom domains, images, send_email, crons and the upload fields (main upload kit, R2 binding, ratelimits). The watch config uses a synthetic main instead of `kit/fleet-watch/worker.ts`.
- X8. Wrangler wrote 126 unsanitized debug logs to `~/.config/.wrangler/logs/` (09:51 to 10:17 UTC). They are outside the edit grant and were not deleted. The operator decides.

Observations:

- S1. `deployments status --json` on an absent Worker exits 1 with "This Worker does not exist on your account. [code: 10007]". The caller at deploy-core.ts:592 looks for "no deployments".
- S2. A new R2 bucket already has the "Default Multipart Abort Rule", so the "empty" lifecycle list is not empty.
- S3. `r2 bucket info --json` reported object_count "0" with one object present (usage lag).
- S4. `r2 object get` on an absent key exits 1 and leaves a 0-byte file at `--file`.
- S5. `d1 time-travel info --json` prints pure JSON `{"bookmark": ...}`. FK-U answers the text `bookmark: bk-1`. run-upgrade.ts parseBookmark (:668-675) accepts both.
- S6. `r2 bucket lock add --retention-days 30` writes Age maxAgeSeconds 2592000 (30 × 86400).
- S7. `d1 create` and `kv namespace create` did not rewrite wrangler.jsonc in cwd. `d1 create` reports region EEUR.
- S8. `d1 export` prints "Using fallback value in non-interactive context: yes".
- S9. The watch deploy (workers_dev false, no routes) prints "No targets deployed".
- S10. Wrangler 4.143.1 installs a `cf-wrangler` bin and prints an update notice (4.151.1) and a telemetry notice. Both appear in the recordings.
- S11. The dry-run gzip size parse (emdash-profile.ts:272) matched: 0.19.

## Scripts left for review

In `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/a5dd9d94d303de481/`: lib.ts, preflight.ts, p1.ts, p2.ts, p3.ts, cleanup.ts, finalize.ts, plus inventory.md, cleanup-inventory.json, run-log.jsonl, preflight.json and network-config.json. Each script runs as `bun --env-file=<framework>/.env <script>`.
