# Brief U1: schemas, contracts, halts, fleet library

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u1 (detached, at leaf HEAD ac98d5c13). Skill root below: `.claude/skills/admin-emdash-fleet/` (new, inside that worktree).
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Create the data schemas, TS contracts, fleet halt codes and the fleet library (`readFleet`, `siteContext`) for the new skill. Plan decisions D2, D3, D4, D5 (key shape only), IN3, IN5. Wave 1, no prerequisite. Owns exactly: `data/emdash-fleet.schema.json`, `data/backup-manifest.schema.json`, `data/backup-run-record.schema.json`, `data/alert.schema.json`, `data/fleet-heartbeat.schema.json`, `scripts/libraries/contracts.ts`, `scripts/libraries/halt.ts`, `scripts/libraries/fleet.ts`, `test/fleet.test.ts`. Shared test resource: none.

## 2. Acceptance criteria
1. `readFleet(path)` returns a typed `Fleet` for a valid YAML file and throws on a file with an unknown top-level or site key, and on a site missing `workspace` (schema has `additionalProperties: false` everywhere).
2. `siteContext(site)` resolves deploy config, account and backup bucket. It halts `RUNTIME_NOT_EMDASH` when `worker.runtime` is not `"emdash"`, and `BACKUP_BUCKET_ENV_EMPTY` when the env named by registry `emdash.backup_bucket_env` is unset or empty. It never calls `resolveEmdashAccount`.
3. `FleetHalt` carries `code`, `message`, structured `context`, and the closed code union in D2.
4. Each schema validates a hand-written valid example in the test and rejects one with an unknown key.

## 3. Read-first list
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines 86-87, 239-242, 704-705 (`readYaml` + `assertValidSchema` + registry and project schema imports)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/{contracts,env-resolver,json-schema,halt-codes}.ts`
- `.claude/skills/dev-cf-workers-deploy/data/{deploy-accounts,project-deploy}.schema.json`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md` (D2, D3, D4, D5, Interfaces)

## 4. Change list and interfaces
- `data/emdash-fleet.schema.json`: `{_schema_version: "1.0.0", sites: [{repo_root: string (absolute path), workspace: string}]}`, `additionalProperties: false`, all keys required.
- `data/backup-manifest.schema.json`: `{_schema_version "1.0.0", worker, run_id, created_at, d1_database_id, time_travel_bookmark, deployed_commit, build_id, active_worker_version, emdash_version, emdash_cloudflare_version, lockfile_sha256, export_key, export_sha256, media_prefix, media: [{storage_key, sha1}]}`.
- `data/backup-run-record.schema.json`: `{_schema_version, run_id, worker, status: "ok"|"failed", started_at, finished_at, manifest_key: string|null, alert_inbox, error: {code, message}|null}`.
- `data/alert.schema.json`: exactly `{_schema_version, id, created_at, source: "backup"|"health"|"runner", worker, alert_inbox, subject, body}`.
- `data/fleet-heartbeat.schema.json`: `{run_id, kind: "backup", started_at, finished_at, sites: [{worker, status, alert_inbox}]}`.
- `scripts/libraries/contracts.ts`: one TS type per schema (Fleet, FleetSite, BackupManifest, BackupRunRecord, Alert, FleetHeartbeat) plus `SiteContext = {site: FleetSite; config: ProjectDeployConfig; account: ResolvedCloudflareAccount; bucket: string; workerName: string}`. Import L4 types from `../../../dev-cf-workers-deploy/scripts/libraries/contracts`.
- `scripts/libraries/halt.ts`: `FleetHaltCode` union = FLEET_SETUP_MISSING, FLEET_FILE_MISSING, FLEET_LINGER_OFF, DEPLOYED_COMMIT_UNVERIFIED, DEPLOYED_COMMIT_MISSING_LOCALLY, RUNTIME_NOT_EMDASH, BACKUP_BUCKET_ENV_EMPTY, MEDIA_HASH_MISMATCH, MEDIA_HASH_UNVERIFIABLE, UPLOAD_READBACK_MISMATCH, RESTORE_COMPARE_FAILED, DRILL_CLEANUP_UNPROVEN; class `FleetHalt extends Error` with `code`, `context: Record<string, string|number|boolean|null>`; `fleetHalt(code, message, context?): never`.
- `scripts/libraries/fleet.ts`: `readFleet(path: string): Fleet` (sync or async, your choice, but export both consumers can call; prefer async `readFile`), `addSite(fleet, site): Fleet` (pure, idempotent, returns the same value when `{repo_root, workspace}` already present), `siteContext(site: FleetSite): SiteContext`. `siteContext` resolves paths relative to `site.repo_root`: registry `.spec/shared/infrastructure/deploy-accounts.yaml`, deploy config `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`; uses L4 `resolveAccount`; bucket = `readSecret(entry.emdash.backup_bucket_env)` where `entry` is the registry account matching `config.account_label`; halts `BACKUP_BUCKET_ENV_EMPTY` on missing or empty. Because it reads process env, tests set env then restore it. The registry loader in `deploy-core.ts` is not exported; copy the same `load` + `assertValidSchema` call with L4's schema JSON imported from `../../../dev-cf-workers-deploy/data/*.schema.json`. `emdash` runtime check reads `config.worker.runtime`.
- `FleetHalt` is local. Do not edit L4's `halt-codes.ts`.

## 5. Do-not, reasons, exceptions
- Do not edit anything outside the owned paths (parallel unit U2 owns other paths; overlap makes cherry-picks conflict). Exception: none.
- Do not stage or commit `.claude/settings.json` (operator-owned change). Stage explicit paths only.
- Do not add try/catch fallbacks or optional chaining over schema-guaranteed fields (repo rule: parse once at the boundary).
- Do not call `resolveEmdashAccount` (design: it does not return the backup bucket).
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A.
Restated: stay inside owned paths (conflict-free cherry-pick), no settings.json (operator-owned), no defensive checks (single boundary parse), no `resolveEmdashAccount` (wrong data), mismatch over scope change unless A revises.

## 6. Ordered steps (about 9 files, under 40 turns)
1. `bun install --frozen-lockfile` in the worktree.
2. Write `test/fleet.test.ts` first for criteria 1, 2, 4 (use temp dirs holding a registry, a deploy.yaml and a fleet file; take valid registry and deploy.yaml shapes from L4's schemas and `data/deploy-accounts.example.yaml`). Confirm red.
3. Write schemas, `contracts.ts`, `halt.ts`, `fleet.ts` until green.
4. Commit only owned paths with message `emdash-fleet-backup U1: schemas, contracts, halts, fleet library`.

## 7. Commands
- `bun test .claude/skills/admin-emdash-fleet/test/fleet.test.ts`
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- `tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts .claude/skills/admin-emdash-fleet/test/fleet.test.ts`

## 8. Done-when, evidence and report
Criteria 1 to 4 pass with pasted output. Link each criterion to its test name.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.
