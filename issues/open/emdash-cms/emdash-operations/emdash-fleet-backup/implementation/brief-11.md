# Brief U11: backup run repairs (review B findings F2, F3, F4, F5)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u11 (detached at leaf head `8095ca722`). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Four defects found in review, all in the daily backup path. Plan decisions D6, D7, IN1, IN2 refined. Binding facts per defect:

- F2 (active version). `backup-site.ts` stores `newestDeployment(deployments).id` as `manifest.active_worker_version`. That is the deployment ID. The serving Worker version ID is `deployments[0].versions[0].version_id` (Cloudflare deployment response, `versions: [{version_id, percentage}]`). Live proof: the V2 fixture manifest has deployment ID `d689449c-5fda-4617-89c3-6dea050340a9` while the deployment serves version `056412bf-9c7f-42a4-99a6-61d1236cfc01` at 100%. L4's `client.listDeployments(name)` returns only `{id, created_on}`, and L4 files are out of scope.
- F3 (credentials). The installed service runs Bun in the consumer checkout, so the parent loads the consumer's `.env`, and `run-backup.ts` `bunSpawn` passes the whole `process.env` to each per-site child. Bun keeps inherited values over `.env` file values, so a client's own `.env` credentials (rotated token, bucket name) lose to the parent's. Design: each site's child must get its credentials from that client repo's `.env` (cwd = `site.repo_root`).
- F4 (stale checkout). If a registered `repo_root` was moved or deleted, `Bun.spawn` with that `cwd` throws before returning an exit code. The rejection escapes `backupOne` and `runBackup`, so later sites are skipped and no heartbeat is written.
- F5 (early refusal). A registered project whose valid `deploy.yaml` now says `runtime: static` is refused by `siteContext` (`RUNTIME_NOT_EMDASH`) before `backupSite` owns failure recording and before the CLI prints a `SiteResult`. No failed run record, no alert, and `run-backup.ts` `deadResult` gives it an empty account so it is filtered out of every heartbeat. Design requires a failed per-site run record plus one alert, and a heartbeat that lists successful and failed sites.

## 2. Acceptance criteria
1. F2: the manifest's `active_worker_version` equals the `version_id` of the newest deployment's version serving 100%. The test feeds a representative deployments response where the deployment `id` and the `version_id` differ, and asserts the version ID. When the newest deployment has no version at 100% (or more than one), halt `DEPLOYED_COMMIT_UNVERIFIED` naming the deployment (no manifest written). `Deployment` type and window check keep using `created_on` and the deployment `id` for the window message.
2. F2 doc: `subroutines/phases/backup.md` step 6 (and any other line repeating the wrong mapping) says the version ID.
3. F3: the child env built by `run-backup.ts` carries only ordinary execution variables (at least `PATH`, `HOME`, `USER`, `LOGNAME`, `SHELL`, `LANG`, `LC_ALL`, `TMPDIR`, `TZ`, `XDG_*`, `BUN_INSTALL`, and `TERM`, each only when set), never the parent's credential or `TAMDOMA_*`-style variables. Keep one exported pure function `childEnv(parent)` for it. A real-subprocess test (no fake spawn) writes a temp client dir with a `.env` holding a synthetic value for a name, sets a conflicting synthetic value for the same name in the parent env, spawns through `bunSpawn`, and shows the child sees the `.env` value. Print only booleans. Red before, green after.
4. F4: a `repo_root` that does not exist yields a failed outcome for that site (stderr line naming the workspace and the path), the fleet continues, and the next runnable site runs and gets its heartbeat. Test with a real missing directory and `bunSpawn` (not an injected exit code), then a runnable second site via the injected spawn. Exit code of `runBackup` is non-zero.
5. F5: through the actual CLI path (spawn `bun scripts/backup-site.ts --workspace <ws>` with cwd a temp client repo whose valid `deploy.yaml` has `runtime: static` and whose registry resolves), the process exits non-zero and prints a last-line `SiteResult` JSON with `status: "failed"`, the worker name, the account label and a `run_id`. `run-backup.ts` then lists that site as failed in the heartbeat. A failed run record and one alert are written when the bucket resolves (it does for the static case, since only the runtime check refuses). If the config has no `alert_inbox` (static profiles may omit `worker.emdash`), return a mismatch with evidence of the schema constraint instead of inventing a value. Update the existing `run-backup` test that codifies "a child with no result line is omitted" only where it conflicts. A child that dies for any other reason before printing a result still has no known identity and stays omitted.
6. No existing test is weakened. Existing assertions that encoded the old deployment-ID mapping (`version-newest`) are changed to the correct mapping, with the reason noted in the report.

## 3. Read-first list
- `scripts/backup-site.ts` (`backupContext`, `createBackup`, `backupSite`, `main`), `scripts/run-backup.ts`, `scripts/write-heartbeat.ts`, `scripts/libraries/{cf-builds,deployed-commit,fleet,contracts,halt}.ts`, `test/{backup-site,run-backup,fleet}.test.ts`, `test/helpers/fake-runner.ts`, `subroutines/phases/backup.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`listDeployments`) and `.claude/skills/_shared/libraries/cf-transport/index.ts` (`requestCf`), the pattern `cf-builds.ts` already uses for a Cloudflare read with a parsed schema
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/review-B.md` sections F2 to F5 and `review-B-evidence.json`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- F2: add `listDeployments(account, workerName)` next to `listBuilds` in `cf-builds.ts` (or a sibling library file you own), via `requestCf` GET `/workers/scripts/<name>/deployments`, response schema parsed once at the boundary, returning `Deployment` with `id`, `created_on` and `versions: {version_id: string; percentage: number}[]`. Extend `Deployment` in `deployed-commit.ts`. Replace `readDeployments` wiring in `backup-site.ts` `main`. Add one pure helper that returns the serving version ID.
- F3, F4: `run-backup.ts` only (`childEnv`, `bunSpawn`, `backupOne`). Handle the spawn rejection as a failed site outcome with a named error, not a broad catch: catch only the missing-directory case (check `existsSync(site.repo_root)` before spawning, halt with a specific error) so other errors still propagate.
- F5: `backup-site.ts` `main` and `fleet.ts` `siteContext`. Keep a refusal's identity: make `siteContext` refusals carry the identity already parsed (worker name, account label, alert inbox when present) so `main` can print the failed `SiteResult` and, when the bucket and account resolve, write the failed run record and alert through existing `writeRunRecord`/`writeAlert`. Reuse `backupSite`'s failure branch rather than duplicating it if that is the smaller change.
- You own: `scripts/backup-site.ts`, `scripts/run-backup.ts`, `scripts/write-heartbeat.ts`, `scripts/libraries/{cf-builds,deployed-commit,fleet,contracts}.ts`, `test/{backup-site,run-backup,fleet}.test.ts`, `subroutines/phases/backup.md`. You may add halt codes only by returning a mismatch, because unit U10 owns the one edit in `halt.ts` (`FLEET_FILE_LOCKED`). Use existing codes.

## 5. Do-not, reasons and exceptions
- Do not edit `scripts/run-register.ts`, `scripts/libraries/halt.ts`, `scripts/libraries/fleet-lock.ts`, `test/register.test.ts`: unit U10 owns them in parallel. Exception: none.
- Do not edit L4 files (`cf-rest.ts`, `wrangler-runner.ts`, `halt-codes.ts`): outside this leaf. Exception: none.
- Do not touch `resolveDeployedCommit` selection logic or the empty-`commit_hash` handling: a separate finding about manual Builds needs a locked-decision change and is not in this unit. Exception: none.
- No broad `try/catch`, no success-shaped error handling, no fallback identity values.
- Never read local `HEAD` for `deployed_commit`. No `time-travel restore` string, no delete under `sites/`, no raw `d1 export` output in records.
- Do not stage `.claude/settings.json`. Stage explicit paths. Add no co-author line to commit messages. Never open or print `.env` files in the repo checkout: test `.env` files are created inside temp dirs by the test itself with synthetic values only.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: only the four defects, no edits in U10's files or L4, manual-Build logic untouched, no broad catches or invented values, standing backup safety rules kept, synthetic test values only, settings.json untouched, no co-author, mismatch over scope change.

## 6. Ordered steps
Advisory size: about 8 files, 40 turns or fewer.
1. Tests first, one per defect (criteria 1, 3, 4, 5). See each fail on current code and paste the red output.
2. F2 library and wiring, then `backup.md`.
3. F3 `childEnv` and `bunSpawn`, real-subprocess test green.
4. F4 missing-directory outcome.
5. F5 identity-keeping refusal and CLI-path test, heartbeat listing.
6. Run section 7 commands. Commit only your chunk with explicit paths: `git commit -m "emdash-fleet-backup U11: backup run repairs from review"`.

## 7. Commands
Install first: `bun install --frozen-lockfile`.
- `bun test ./.claude/skills/admin-emdash-fleet/test` (leading `./` is required).
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- Typecheck of touched files: `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun <touched .ts files>`

## 8. Done-when, evidence and report
Criteria 1 to 6 hold, red then green evidence for F2, F3, F4 and F5 is pasted, the suite is green, the commit ID is returned. Report these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
