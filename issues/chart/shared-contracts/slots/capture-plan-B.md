# Slot B: capture plan

Read 2026-10-16. Inspected main `1f2201dea`. These are blind planning notes, not capture results. No Wrangler command or Cloudflare API operation was run. No environment files were read.

## Q1. Captures

### 1. Pick, reason and cost

Use a small, disposable synthetic fixture suite, executed by A through the same account resolution as the production callers, with raw process recording beneath the runner. Record each actual argv and scenario, including output files and nonzero exits. Run the two pinned versions separately. Capture failures directly rather than running an entire production deployment or backup to reach them.

Estimate: **150–210 minutes total**, assuming credentials, account entitlements and a project-local installation of each pin are ready. Allocate 20–30 minutes to identity/fixture preparation, 25–35 to Pages, 35–50 to Workers and fleet success cases, 40–55 to failure reproductions, and 30–40 to cleanup, sanitation and replay checks. These are estimates, not measured timings. Token issuance delays, a changed backend error, or failed cleanup can extend this. They hold handoff rather than justify fabricated recordings or a narrower case list.

#### Pin directories and case inventory

All paths below are relative to `.claude/skills/`. Each row can have several case directories. Placeholders denote correlated synthetic values, not wildcard replay matching. Store the concrete argv array and declare its scenario.

- **P1:** `dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/` maps to Pages `wrangler-version.txt`.
- **P2:** `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/standard/` maps to Workers `wrangler-version.txt`.
- **P3:** `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/` maps to Workers `wrangler-emdash-version.txt`. Fleet and upgrade use this corpus.

The `standard`/`emdash` subdivision resolves the two pin files having the same version while preserving their own directories. Case paths are `<version>/<pin-role>/<case>/` for Workers. Declare that mapping explicitly instead of silently making the two pins share one directory. When only one pin changes, only its mapping moves.

| Cases | Pin | Actual production argv after `wrangler` | Fixture/scenario |
|---|---|---|---|
| P1-version | P1 | `--version` | Exact pinned binary |
| P1-identity | P1 | `whoami --json` | Real parser refusal. No invented success at this pin |
| P1-deploy | P1 | `deploy --config <config>` | Minimal static Worker, bootstrap and shutdown configurations |
| P1-upload | P1 | `versions upload --config <config> --tag <attempt> --message <attempt>` | Existing synthetic Worker and new static content |
| P1-promote | P1 | `versions deploy <version>@100% --name <worker> --yes --message <attempt>` | Version returned by upload |
| P1-status | P1 | `deployments status --name <worker> --json` | Deployed Worker and no-deployment scenario consumed by caller |
| P1-view | P1 | `versions view <version> --name <worker> --json` | Captured uploaded version, preserving IDs across cases |
| P2-version | P2 | `--version` | Standard project-local binary |
| P2-deploy | P2 | `deploy --config <config>` | Standard bring-up and go-live config shapes, synthetic assets, no production route |
| P2-bucket | P2 | `r2 bucket create <bucket>` | Empty uploads bucket |
| P2-lifecycle | P2 | `r2 bucket lifecycle list <bucket>` and `r2 bucket lifecycle add <bucket> <rule> --expire-days <days> --force` | Empty rules then configured uploads rule. Read the current upload settings for days |
| P3-version | P3 | `--version` | EmDash binary, including restored project root |
| P3-d1-create | P3 | `d1 create <database>` | Empty synthetic database |
| P3-kv-create | P3 | `kv namespace create <title>` | Success and missing-KV-Edit identity |
| P3-bucket-create | P3 | `r2 bucket create <bucket>` | Media, backup and restore fixtures |
| P3-dry-build | P3 | `deploy --dry-run --outdir <directory>` | Minimal valid EmDash-shaped built bundle. Capture generated files |
| P3-deploy | P3 | `deploy` | Fully specified bindings success and missing SESSION ID failure, preserving generated-config discovery context |
| P3-secret | P3 | `secret put <name>` | Existing fixture Worker, synthetic value through stdin. Names come from declared worker secret list |
| P3-watch | P3 | `deploy --config <config>` | Minimal fleet-watch-shaped Worker with synthetic bindings/config |
| P3-bookmark | P3 | `d1 time-travel info <database> --json` | Seeded synthetic D1, shared by backup and upgrade |
| P3-export | P3 | `d1 export <database> --remote --output <file>` | Ordinary tables success and FTS5 refusal. Capture file existence/content as well as streams |
| P3-import | P3 | `d1 execute <database> --remote --file <file> --yes` | Correctly ordered synthetic SQL and child-before-parent failure |
| P3-lock | P3 | `r2 bucket lock list <bucket>` and `r2 bucket lock add <bucket> backups-30d sites/ --retention-days 30` | Empty rules and installed rule |
| P3-expiry | P3 | `r2 bucket lifecycle list <bucket>` and `r2 bucket lifecycle add <bucket> expire-31d sites/ --expire-days 31 --force` | Empty rules and installed rule |
| P3-object-put | P3 | `r2 object put <bucket/key> --file <file> --remote` | Small synthetic manifest, SQL or text bytes |
| P3-object-get | P3 | `r2 object get <bucket/key> --file <file> --remote` | Existing object, locked object after delete, and confirmed absent object |
| P3-object-delete | P3 | `r2 object delete <bucket/key> --remote` | Unlocked success and locked apparent success with surviving object |
| P3-bucket-info | P3 | `r2 bucket info <bucket> --json` | Synthetic media bucket for health checks |
| P3-worker-delete | P3 | `delete --name <worker> --force` | Restore-drill fixture Worker |
| P3-d1-delete | P3 | `d1 delete <database> -y` | Restore-drill fixture database |
| P3-kv-delete | P3 | `kv namespace delete --namespace-id <id> -y` | Restore-drill fixture namespace |
| P3-bucket-delete | P3 | `r2 bucket delete <bucket>` | Emptied restore-drill bucket |

Use distinct scenarios when argv is identical but a consumed configuration or response shape differs. `secret put` uses the configured names `EMDASH_OAUTH_GITHUB_CLIENT_ID` and `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`, with disposable synthetic values, never actual OAuth credentials.

The satellite wrapper is not an unrestricted requirement to record every Wrangler command. `.claude/workflow/scripts/lib/satellite-live-wrangler.ts` forwards argv through the Pages runner. Its concrete caller in `run-satellite-update-replay.ts:2727–2728,2872` uses `versions list --name <worker> --json`, `deployments list --name <worker> --json`, and `delete --name <worker>`. These belong to the **P1 live proof and cleanup sequence**. The inspected offline seam does not answer the list commands. Its permissive delete branch is the dead fake branch explicitly excluded by Taken 4a. Remove that branch as decided. Do not treat the live cleanup call as a reason to preserve an otherwise unused fake branch. If a test actually replays one of these wrapper calls, add its real P1 recording and identify that test before handoff.

Also exclude remote Workers Builds command strings from the local fake inventory, manual `d1 time-travel restore` instructions printed by upgrade, and REST preload answers. Cleanup and fixture setup operations still require real results, but do not automatically become replay cases without a production fake consumer. Fleet snapshot's eventual export sequence must replace/add the appropriate P3 cases when settled, not inherit an obsolete export success.

#### Identity

Workers resolves `.spec/shared/infrastructure/deploy-accounts.yaml` through the workspace deploy config's `account_label`. The inspected registry label is `tamdoma-primary`, with `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`. Fleet resolves this registry from each site's repository and workspace, not automatically from the framework checkout. Upgrade uses the same Workers account machinery. Resolve and record the selected label for each fixture project.

Pages and the satellite wrapper resolve the selected `infrastructure.cf_hosting_pool` entry from the consumer network config. Record its label and `account_id_env`/`api_token_env` variable names. Do not substitute the Workers registry merely because both can reach the same account. The concrete consumer config/label is a prerequisite A must supply.

Runners pass these credentials as `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Never store their values. Fixture projects must point to newly created resource names. In particular, do not use the existing bucket referenced by `TAMDOMA_EMDASH_BACKUP_BUCKET`. Disable public R2 access and custom domains. Worker fixtures serve only synthetic content and have no production route or scheduled work.

#### Real failure reproductions

| Failure | Fixture and identity | Cleanup and authenticated read-back | Worst-case leftover |
|---|---|---|---|
| F1: Pages `whoami --json` refusal | Exact 4.54.0 binary, Pages selected identity, production runner's noninteractive environment. Execute this exact argv. A successful `whoami` without the flag is not a success recording for it | No remote fixture is required. Remove local capture scratch after sanitized output is saved | Local output only. Any unexpectedly successful response is recorded as observed and the discrepancy investigated |
| F2: FTS5 export refusal | P3 identity creates an isolated D1 with an ordinary table plus synthetic `_emdash_fts_blog` FTS5 virtual table. Confirm table exists, then run the production export argv. Separate ordinary-only D1 gives the success control | Delete both fixture D1 databases, then authenticated database listing/detail confirms absence. Remove local SQL and raw streams | Two synthetic databases and local exports. Never drop tables in a real site's DB to obtain the success case |
| F3: KV authentication 10000 | Operator provisions a separate, valid, short-lived token for the same account, with required account access but without Workers KV Storage Edit. Map it in fixture registry context using proposed variable `CAPTURE_CF_NO_KV_API_TOKEN`. Attempt exact namespace-create argv. Full registry identity creates a separate control namespace successfully | Full identity lists namespaces and removes every run-owned namespace, including any unexpectedly created by the negative case, then lists again. Issuer revokes the restricted token and verifies it is revoked/absent | Synthetic namespace and a still-valid restricted token. Do not revoke or weaken the production token |
| F4: missing SESSION binding | P3 identity, minimal adapter-shaped build and generated Wrangler config with `kv_namespaces: [{binding: "SESSION"}]` and no ID. Establish a synthetic placeholder Worker first. Match production cwd, config discovery and noninteractive stdin. Record `deploy`; compare deployments before/after. Separate valid-ID config supplies success control | Delete Worker, confirm absence in authenticated script listing. Enumerate run-owned KV resources after the failed attempt because auto-provisioning may occur. Delete any created namespace, verify absence | Worker/version/assets and possibly KV namespace. No production hostname or real data |
| F5: D1_RESET_DO import | P3 identity, fresh D1, SQL defining and inserting synthetic `media` referencing `media_folders` before that parent exists. Keep foreign-key declaration and ordering from the report. A second fresh D1 gets all table definitions first, then data and indexes with required deferral | Delete both D1s and verify authenticated absence, remove local SQL. Treat failed imports as possibly partially applied | Two synthetic databases, possibly partially populated |
| F6: locked delete reports success | P3 identity creates a dedicated backup fixture bucket, installs the exact 30-day `sites/` lock rule, uploads a few synthetic bytes beneath that prefix. Record delete's real exit/streams and get's matching bytes afterward. Separate unlocked object gives delete-success control | Remove the lock rule by its returned ID, list rules to prove removal, delete objects, get each to confirm genuine object-not-found, then delete bucket and confirm absence in authenticated bucket listing. Remove lifecycle rules if needed before teardown | Private bucket, rule and tiny object, potentially retained for the 30-day lock period if rule removal fails. Lifecycle expiry is not proof of removal |

For F3, a random invalid token is not equivalent to a valid token lacking one permission. Record the restricted token's declared permission scope and establish that its authentication is valid without exposing its value. Provisioning this identity is an operator prerequisite. It must not force broad token-management permissions onto the production deploy token.

For F5, the minimal fixture may produce a clearer error on today's backend even at the old CLI pin. If so, preserve that observation, then try a synthetic schema with the reported table relationships. Do not claim the exact `D1_RESET_DO` failure was reproduced unless it actually was. The same principle applies to changed binding auto-provisioning and lock-delete behavior. Historical reports guide probes, they are not recordings.

Every resource gets a run-unique name and is entered into a cleanup inventory before the next step. Ordinary success fixtures use the same cleanup routes as their failure counterparts. Worker removal covers fixture versions and secret storage, followed by script absence. KV, D1 and R2 require account-scoped authenticated absence checks. A 403, timeout or empty local output is not absence. Cleanup failures leave a concrete resource/owner/removal-action finding and hold handoff. No retained fixture is planned. If retention is proposed, agree purpose, owner, removal date, exposure and cleanup route before creation.

### 2. Rejected options

- O1: Capture production resources or replay real backup exports. They add private-data and retention problems without improving the command contract.
- O2: Change the primary token's permissions to reproduce 10000. It disrupts unrelated callers and makes the failure identity hard to audit.
- O3: Use a one-day lock instead of the production rule and call it exact coverage. It is useful for exploration but does not capture the production add argv. Remove the exact fixture lock afterward instead.
- O4: Require a successful `whoami --json` at 4.54.0. That would recreate the fabricated behavior this work is removing. Capture its refusal and let the owning bug chart repair its caller.
- O5: Upgrade Pages or migrate to `cf` during capture. Both are foreclosed here and need separate live proof.

### 3. Evidence, tier, source and date

All sources read 2026-10-16.

- **Operator:** brief, chart Destination, `stub-recordings.md` Question/Taken and `capture-plan.md` Question/Carries. These fix coverage, identity, sanitation, read-back and handoff requirements.
- **Better-than-training, repository source:** Pages `scripts/deploy-core.ts:268–290,586–600`, `scripts/shutdown-core.ts:212`, `subroutines/validation/preflight/index.ts:87`, and `test/offline-cloudflare/index.ts:156–226`. These establish actual argv and the invented identity answer.
- **Better-than-training, repository source:** Workers `scripts/deploy-core.ts:2612–2686,2809–2812,2947–2975,3624`, `scripts/libraries/wrangler-runner.ts`, `scripts/libraries/r2-lifecycle.ts`, and `scripts/libraries/env-resolver.ts`. These establish two pin roles, stdin secrets, file outputs, rules and account resolution.
- **Better-than-training, repository source:** fleet `scripts/run-setup.ts:52–93`, `backup-site.ts:129–148`, `run-restore-drill.ts:213–286`, `run-watch-install.ts:158`, `libraries/backup-store.ts`, `libraries/health-checks.ts:286`, `libraries/fleet.ts`, and `test/helpers/fake-runner.ts`. Upgrade `scripts/run-upgrade.ts:743–746` shares bookmark/export. The current fake manufactures export files and successful results.
- **Better-than-training, recorded first-hand repo probes:** `issues/chart/emdash-cms/forks/deploy-runtime.md`, `operations.md`, `issues/seeds/196-admin-emdash-fleet-backup-fails-for.md`, and `issues/chart/satellite-deploy-truth/INTAKE.md`. The deployment and operations reports identify the permissions, missing SESSION ID, lock-delete mismatch and SQL ordering failure. These historical reports need fresh pin-specific captures.
- **Better-than-training, primary docs:** [D1 import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/) documents virtual-table export restrictions. [D1 foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/) explains enforcement and deferred checks. They support synthetic schema controls, not a guarantee of a particular error string.
- **Better-than-training, primary docs:** [R2 bucket locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/) documents rule removal, including `r2 bucket lock remove <bucket> --id <rule-id>`. [Bucket deletion](https://developers.cloudflare.com/r2/buckets/delete-buckets/) requires removing locks before emptying. These supply the immediate cleanup route missing from the historical one-day probe. Validate that route with the pinned tool before placing the locked object.

### 4. Pitfalls and what removes them

- R1: Successful wrappers hide raw process behavior. Capture below `text`/`exportToFile`, before redaction or exception conversion, then sanitize before committing. In particular, the fleet fake's export placeholder is not Wrangler stdout.
- R2: Captures leak credentials through export download URLs or debug files. Use synthetic data, keep raw output out of tracked paths, replace sensitive URL tokens, paths and identifiers consistently, review every emitted file, then delete raw scratch. Preserve consumed fields and ID relationships.
- R3: Today's documentation describes behavior that differs from the pin. Real pinned invocations decide the recording. Save CLI version, cwd/config shape, stdin mode, relevant nonsecret environment, date and scenario beside it.
- R4: Cleanup is inferred from exit 0. Independently read authenticated state after every deletion. For locked objects the surviving get is part of the failure case, and absence after unlock/delete is separate cleanup proof.
- R5: A helper accepts unspecified commands. Keep an explicit case inventory tied to callers and tests. Unknown argv/scenario fails. Identity/config prerequisites missing from this plan remain pending, never guessed.

### 5. Missing questions

Which consumer network config and hosting-pool label will A use for P1? Who issues the restricted KV token, and is that prerequisite ready? Both are needed before execution. Also confirm the explicit `standard`/`emdash` directory mapping because the existing layout wording does not distinguish two equal-valued pins within one skill.

## Q2. Re-capture home

### 1. Pick, reason and cost

Land a small **operator-run repository command** in the recordings leaf, with shared mechanics under `.claude/skills/_shared/` and explicit fixtures/case definitions beside the owning pin's data. The chart stores the initial evidence and decisions. It must not be the only home of the tool needed after every pin bump. Cost: maintaining the bounded case inventory and fixture cleanup with changes to production argv.

The leaf must prove:

1. A1: One documented invocation selects a declared pin/case set, resolves the intended registry identity and uses that exact project-local binary. Fleet checks the EmDash pin in every execution root, including its restored worktree.
2. A2: Capture saves raw exit/streams/files plus scenario/context, then produces sanitized recordings with correlated IDs intact. Real fixtures exercise success and reported failure semantics. No token, presigned credential or private content reaches committed output.
3. A3: Fixture creation, failure and teardown are exercised, including authenticated absence and a surfaced cleanup failure. Capture never substitutes exit 0 for deletion proof or silently points at existing production resources.
4. A4: Replays use the one shared helper. Wrong pin, missing argv/scenario and production imports of recordings fail. Relevant tests consume the actual recorded formats, including file outputs and nonzero exits, rather than retaining permissive `{}` responses.
5. A5: Re-record is explicit and operator-run. Tests never contact Cloudflare to refresh data. A semantically unchanged normalized observation leaves the existing recording unchanged. A changed answer is reviewed against the owning live failure before replacement.
6. A6: A subsequent pin/case update can use this command without reading archived chart instructions or creating another ad hoc script. The initial real captures still happen before handoff, as locked. Later tooling cannot retroactively satisfy that gate.

### 2. Rejected options

- O6: Chart-only script. It leaves the maintenance operation outside the shipped contract and encourages each repair to reconstruct identity and cleanup.
- O7: Build a generic multi-provider capture framework. Only the present tool-keyed recording format and bounded Wrangler scenarios are needed. A future `cf` pin can reuse the storage/replay mechanics without designing its commands now.
- O8: Refresh recordings automatically on failing tests. It can replace a valuable failure with whatever a changed API happens to return and requires credentials in ordinary tests.

### 3. Evidence, tier, source and date

Read 2026-10-16. **Operator:** Taken 1a, 2a and 5a require reusable replay, tool-keyed directories and operator re-capture. **Better-than-training:** the inspected shared runners, fleet fake and Pages seam show the shared mechanics and consumer-specific scenarios. **Better-than-training, primary documentation:** [Cloudflare CLI overview](https://developers.cloudflare.com/cf/) identifies `cf` as beta and notes that project commands can invoke Wrangler or other tooling. That supports storing tool and delegated version provenance. It does not justify migrating this work or postponing current Wrangler correctness.

### 4. Pitfalls and what removes them

Keep capture and replay outside production imports. Keep the command bounded to explicit cases, with fixture-specific cleanup, rather than a general mutation runner. Put cleanup and redaction in the shipped path so later operators cannot accidentally bypass the initial chart's rules. Separate tool identity from version so a later `cf` adoption adds new recordings instead of relabelling Wrangler answers.

### 5. Missing questions

No new architecture question is needed. A should assign the command, scenario inventory and first runnable re-capture proof to a named leaf. The pending fleet snapshot export decision must name who updates P3 when that sequence settles.
