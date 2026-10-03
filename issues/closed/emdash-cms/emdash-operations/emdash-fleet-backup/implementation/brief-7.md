# Brief U7: restore drill route

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u7 (detached at leaf head, waves 1 and 2 landed). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Write the `restore-drill` route. Plan decisions D1, D5, D9, D10, D13. Landed: U1, U2 (`export-tool.py reorder|check|sorted-equal`), U3 (`backup-store.ts`), `test/helpers/fake-runner.ts`. Owns exactly: `scripts/run-restore-drill.ts`, `subroutines/phases/restore-drill.md`, `test/restore-drill.test.ts`. Shared test resource: none for unit tests (live run is a later unit).

## 2. Acceptance criteria
1. CLI `run-restore-drill.ts --workspace <ws> [--run-id <id>]` runs from a client repo with cwd = that repo and no other input. `--run-id` selects `sites/<worker>/<run_id>/`; absent it, the newest run folder is used (list R2 keys under `sites/<worker>/`, newest `run_id` by name).
2. Pure-core `runDrill(deps, input)` takes injected seams: `runner` (WranglerRunner), `client` (CfRestClient), `git`, `build`, `fetchUrl`, `now`. Order: (a) download manifest and export through `readBackupObject`; (b) `git cat-file -e <deployed_commit>^{commit}` in the client repo FIRST: when it fails throw `FleetHalt` `DEPLOYED_COMMIT_MISSING_LOCALLY` before any create call and without spawning `git fetch` (assert zero create calls in `runner.calls`, no `fetch` among git calls); (c) `git worktree add <tmp> <deployed_commit>` and `bun install --frozen-lockfile`; (d) `export-tool.py reorder` then `check`; (e) create D1 `drill-<worker>-<ts>`, then `d1 execute <db> --remote --file <reordered> --yes`; (f) `runner.exportToFile` the drill D1 to `<tmp>/reexport.sql`, then `export-tool.py sorted-equal <backup export> <reexport>`; non-equal throws `RESTORE_COMPARE_FAILED`; (g) create R2 bucket `drill-<worker>-<ts>`, put every manifest media copy at its `storage_key`; (h) create KV namespace `drill-<worker>-<ts>-session` (pin its id); (i) render with L4 `renderEmdashDrillConfig` (name, `compatibilityDate`, `d1Name`, `d1Id`, `mediaBucket`, `kvId`, `siteUrl` = `https://drill-<worker>-<ts>.<workers_dev_subdomain>.workers.dev`), write it where L4's bring-up writes the EmDash wrangler config (mirror `deploy-core.ts` EmDash bring-up: find how it writes `wrangler.jsonc`, builds with the project build command, and deploys), build, call `assertEmdashDeployedConfig(<worktree>, EMDASH_DRILL_BINDINGS)` BEFORE `wrangler deploy`, then deploy; (j) anonymous `GET /` must be 200 and one `GET /_emdash/api/media/file/<storage_key>` must return bytes whose sha1 equals the manifest sha1 (`content_hash` after stripping the `sha1:` prefix); (k) read `client.workerSettings(<drill name>)` and require no cron and no `send_email` binding. The drill passes only when sorted-equal, page 200 and media sha1 all hold.
3. Cleanup runs even after a failure (in a `finally`, rethrowing the original error): `wrangler delete --name <drill> --force` (confirm flags in ops S10 rows), `d1 delete`, `kv namespace delete`, each object delete, then `r2 bucket delete`, then `git worktree remove`. Every delete is proven by a read-back, never by the command's output: Worker via `client.listWorkerScripts()`, D1 via `listD1Databases()`, KV via `listKvNamespaces()`, bucket via `listR2Buckets()`, objects via `objectExists` false. A resource still present throws `DRILL_CLEANUP_UNPROVEN`. NOTE: U3's `objectExists` returns false for any failed get, so for object absence ALSO confirm the get error text indicates not-found (match `/does not exist|not found|NoSuchKey|404/i` on the `DeployHalt` message) in a small local helper in this file; rethrow otherwise. Report the exact observed wording to A.
4. Evidence JSON at `<repo>/.spec/workspaces/<ws>/infrastructure/restore-drill-<ts>.json`, rewritten after each resource creation with the names created so far (so a crashed drill can be cleaned), and finally holding: manifest summary, reorder/check results, sorted-equal result (counts only), page status, media sha1 match, drill config read-back results, cleanup read-backs. No env values, no URLs from `d1 export`.
5. No script text contains `time-travel restore`, `git fetch`, or `enable-linger` (test scans the file). A fake `d1 export` whose stdout carries `X-Amz-Signature` leaves no invocation record holding `X-Amz-` or `r2.cloudflarestorage.com`.

## 3. Read-first list
- `.claude/skills/admin-emdash-fleet/{scripts/libraries/{backup-store,fleet,halt,contracts}.ts,scripts/run-setup.ts,scripts/export-tool.py,test/helpers/fake-runner.ts}`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/{emdash-profile,wrangler-runner,cf-rest}.ts` and the EmDash bring-up path in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (grep `renderEmdashWranglerConfig`)
- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md` (D9, D10, D13), `design.md` (run-restore-drill.ts steps 1-12), `issues/chart/emdash-cms/operations/emdash-operations.md` (S4, S10 delete forms, `d1 execute --yes`)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- `run-restore-drill.ts`: exports `runDrill`, `DrillEvidence` type; `import.meta.main` entry builds the real seams from `siteContext({repo_root: process.cwd(), workspace})`; real `createWranglerRunner(account, false, <repoRoot>)` for pre-worktree calls and `createWranglerRunner(account, false, <worktree>)` for the deploy; prints one summary line.
- `subroutines/phases/restore-drill.md`: route doc: command `bun .claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts --workspace <ws> [--run-id <id>]`, outputs, halts, the line that restore of the live DB is an operator step (never scripted).
- Timestamp `<ts>` from injected `now`, compact UTC.

## 5. Do-not, reasons, exceptions
- Never run or write `time-travel restore`: it auto-answers yes non-interactively. Exception: none.
- Never run `git fetch`: the drill must run only the code that is already local. Exception: none.
- Never trust a delete command's output (it lies under locks): prove by list read-back.
- Do not edit outside owned paths (U6 and U8 run in parallel), do not edit L4 files; a bug in L4's renderer found here is returned as a mismatch with a fail-first test proposal.
- Do not stage `.claude/settings.json`; stage explicit paths.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: no restore command (auto-yes), no fetch (only local code is deployable), list read-backs for deletes (outputs lie), own paths only and L4 bugs reported, settings.json untouched, mismatch over scope change.

## 6. Ordered steps (about 3 files, under 40 turns)
1. `bun install --frozen-lockfile`.
2. Write `test/restore-drill.test.ts` (fakes for runner, client, git, build, fetch) for criteria 1 to 5; red first.
3. Write `run-restore-drill.ts` and `restore-drill.md`.
4. Commit: `emdash-fleet-backup U7: restore drill route`.

## 7. Commands
- `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts`
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts .claude/skills/admin-emdash-fleet/test/restore-drill.test.ts`

## 8. Done-when, evidence and report
Every criterion passes with pasted output, each linked to its test name.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.
