# Brief U6: backup route

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u6 (detached at leaf head, waves 1 and 2 landed). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Write the daily `backup` route: per-site backup (`backup-site.ts`), the fleet loop (`run-backup.ts`) and heartbeat writer. Plan decisions D1, D5, D6, D7, D14, IN1, IN2, IN3, IN5. Landed: U1 (contracts, halt, fleet), U2 (`export-tool.py media-keys`), U3 (`backup-store.ts`), helper `test/helpers/fake-runner.ts`. Owns exactly: `scripts/backup-site.ts`, `scripts/run-backup.ts`, `scripts/write-heartbeat.ts`, `scripts/libraries/cf-builds.ts`, `scripts/libraries/deployed-commit.ts`, `subroutines/phases/backup.md`, `test/backup-site.test.ts`, `test/run-backup.test.ts`, `test/fixtures/{builds.json,deployments.json}`; plus one authorized edit: add type `SiteResult` to `scripts/libraries/contracts.ts`. Shared test resource: recorded Builds and deployments JSON (hand-built from the documented field names for now, to be re-recorded from the live run unit).

## 2. Acceptance criteria
1. `resolveDeployedCommit(builds, deployments): {commit: string; build_id: string}` (pure, in `deployed-commit.ts`): picks the newest successful Build, reads `build_trigger_metadata.commit_hash`, requires the newest deployment `created_on` inside `[running_on, stopped_on]` of that Build, else throws `FleetHalt` `DEPLOYED_COMMIT_UNVERIFIED`. A repo whose local HEAD is ahead of that Build still records the Build's commit: the test builds a temp git repo with two commits and Builds naming the first, and asserts the first commit is recorded. Local HEAD is never read for the commit.
2. A deployment `created_on` outside the window halts `DEPLOYED_COMMIT_UNVERIFIED` and `backup-site` writes no manifest (assert no manifest put in `runner.calls`).
3. `backup-site.ts --workspace <ws>` (cwd = client repo) runs the design steps in order: `siteContext`; refuse `worker.runtime !== "emdash"` (`RUNTIME_NOT_EMDASH`, via `siteContext`/config check); time-travel bookmark via `wrangler d1 time-travel info <db>` (find its JSON output form in `issues/chart/emdash-cms/operations/emdash-operations.md` probe rows, parse once); `runner.exportToFile(["d1","export",<db>,"--remote","--output",<tmp>/d1.sql], <tmp>/d1.sql)`; `uploadBackupObject` to `sites/<worker>/<run_id>/d1.sql` and the export sha256 equal to the local file's; `export-tool.py media-keys`; for each key `wrangler r2 object get <media_bucket>/<key> --file <tmp> --remote`, sha1 compared to `content_hash` (the stored value looks like `sha1:<hex>`: strip the `sha1:` prefix; a different prefix or a null hash fails the site with `MEDIA_HASH_UNVERIFIABLE`; a digest mismatch `MEDIA_HASH_MISMATCH`), upload to `sites/<worker>/<run_id>/media/<key>`; active version = newest deployment id; `deployed_commit` + `build_id` from `resolveDeployedCommit`; versions of `emdash` and `@emdash-cms/cloudflare` and `bun.lock` sha256 from `git show <commit>:package.json` and `git show <commit>:bun.lock`; write the manifest to `sites/<worker>/<run_id>/manifest.json` (valid against `backup-manifest.schema.json`), then the run record via `writeRunRecord`.
4. On any failure the site writes a run record `status: "failed"` (error code and message), one alert via `writeAlert` (`source: "backup"`, `alert_inbox` from `config.worker.emdash.alert_inbox`, `id` = `<run_id>-<worker>`), prints the `SiteResult` JSON line, and exits non-zero. On success it prints the same JSON line with `status: "ok"` and exits 0. `SiteResult = {worker, status, alert_inbox, account_label, run_id}` is the LAST stdout line.
5. `run-backup.ts --fleet <path>`: `readFleet`; for each site spawns `bun <skill>/scripts/backup-site.ts --workspace <ws>` with `cwd: site.repo_root` and `env: process.env`; a failed site never stops the others; collects each `SiteResult` (a child that died without a result line counts as failed with the exit code); groups by `account_label`; for each account spawns `bun <skill>/scripts/write-heartbeat.ts --workspace <ws> --results <tmp json>` with `cwd` = the first site of that account, which writes `_runner/backup-heartbeat.json` (`writeHeartbeat`, schema `fleet-heartbeat.schema.json`, `sites` lists that account's results); exits non-zero when any site failed. The spawn function is injected (`spawn(cmd, cwd): Promise<{code, stdout}>`) so the unit test uses fakes: one ok site, one failing site, assert the first result persists, heartbeat lists both, exit non-zero.
6. No invocation record holds `X-Amz-` or `r2.cloudflarestorage.com` (feed a fake `d1 export` stdout holding both through the fake runner), no temp file survives (assert the temp dir is gone), and no script line deletes anything under `sites/` (no delete call exists in the backup scripts; test scans these files for `object delete` and `time-travel restore`).

## 3. Read-first list
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{backup-store,fleet,halt,contracts}.ts`, `scripts/run-setup.ts` (entry pattern), `scripts/export-tool.py`, `test/helpers/fake-runner.ts`, `test/fixtures/README.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/{wrangler-runner,cf-rest}.ts` (`listDeployments`), `.claude/skills/_shared/libraries/cf-transport/index.ts` (`requestCf`)
- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md` (D5-D7, IN1), `design.md` (backup-site.ts steps 1-8), `issues/chart/emdash-cms/operations/emdash-operations.md` (probe rows for time-travel info, Builds list fields `build_trigger_metadata.commit_hash`, `running_on`, `stopped_on`, `build_outcome`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `normalizeBuildStatus` and its build-get response type (Builds field names)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- `cf-builds.ts`: `listBuilds(account, workerTag): Promise<Build[]>` via `requestCf` GET `/accounts/<id>/builds/workers/<worker_tag>/builds` (worker_tag from `config.worker.emdash.resources.worker_tag`), paginated like `cf-rest.ts` `listPaginated` (50 per page); `Build` has `build_uuid`, `build_outcome`, `build_trigger_metadata.commit_hash`, `running_on`, `stopped_on`.
- Deployments: `createCfRestClient(account, false).listDeployments(worker.name)` (`{id, created_on}`), newest first.
- `deployed-commit.ts`: the pure function above plus its input types.
- `run_id` = UTC compact timestamp `YYYYMMDDTHHMMSSZ` from an injected `now`.
- `subroutines/phases/backup.md`: route doc: command `bun .claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet <abs path>` (same front matter style as `subroutines/phases/setup.md`).
- Parse every external response once with a typed parser; no `any`.

## 5. Do-not, reasons, exceptions
- Never read local `HEAD` for `deployed_commit`: a local commit can be ahead of production. Exception: none.
- Never log or store raw `d1 export` output: it holds a presigned URL; use `exportToFile` only.
- No delete under `sites/`; no `time-travel restore` string anywhere in scripts.
- Do not edit L4 files (`cf-rest.ts`, `halt-codes.ts`) or paths owned by units U7, U8.
- No fallbacks: a failed read halts the site, never writes a partial "ok" record.
- Do not stage `.claude/settings.json`; stage explicit paths.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: commit comes from the Build (HEAD can lie), export output never stored (presigned URL), no deletes or restore strings, L4 and other units' files untouched, no partial ok records, settings.json untouched, mismatch over scope change.

## 6. Ordered steps (about 9 files, under 50 turns)
1. `bun install --frozen-lockfile`.
2. Write the tests for criteria 1 to 6 (fake runner, fake spawn, temp git repo), red first.
3. Write `deployed-commit.ts`, `cf-builds.ts`, `backup-site.ts`, `write-heartbeat.ts`, `run-backup.ts`, `backup.md`, the `SiteResult` type.
4. Commit: `emdash-fleet-backup U6: backup route`.

## 7. Commands
- `bun test ./.claude/skills/admin-emdash-fleet/test`
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-emdash-fleet/scripts/backup-site.ts .claude/skills/admin-emdash-fleet/scripts/run-backup.ts .claude/skills/admin-emdash-fleet/scripts/write-heartbeat.ts .claude/skills/admin-emdash-fleet/test/backup-site.test.ts .claude/skills/admin-emdash-fleet/test/run-backup.test.ts`

## 8. Done-when, evidence and report
Every criterion passes with pasted output, each linked to its test name.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.
