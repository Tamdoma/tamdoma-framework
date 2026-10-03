# Brief U3: backup store library

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u3 (detached at the leaf head after waves 1 landed). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Write the library every route uses to put, read and delete-check objects in the backup bucket. Plan decisions D5, D6, D14. Prerequisites landed: U1 (contracts, halt, fleet), U2 (export tool), and A's `test/helpers/fake-runner.ts`. Owns exactly: `scripts/libraries/backup-store.ts`, `test/backup-store.test.ts`. Shared test resource: none (fake runner only).

## 2. Acceptance criteria
1. `uploadBackupObject(runner, bucket, key, file)` puts the file, reads it back to a temp file, and compares sha256. A mismatch throws `FleetHalt` `UPLOAD_READBACK_MISMATCH` with key and both digests in `context`. It returns the sha256 of the file.
2. A key under `sites/` that already exists is refused (write-once) with `FleetHalt` code `BACKUP_KEY_EXISTS`, which you add to the `FleetHaltCode` union in `scripts/libraries/halt.ts` (the one authorized edit outside owned paths).
3. Keys under `_runner/` and `_alerts/` may be overwritten.
4. `readBackupObject(runner, bucket, key): Promise<string>` returns file text via `r2 object get ... --file <tmp> --remote` then reading the file (never `--pipe` for binary media; text objects only), removing the temp file.
5. `objectExists(runner, bucket, key): Promise<boolean>` is true when `r2 object get` succeeds and false only when the runner throws `DeployHalt` for a failed get. Other errors rethrow. Exported for U4 consumers and the drill.
6. `writeAlert(runner, bucket, alert)` validates the alert against `data/alert.schema.json` and writes `_alerts/<alert.id>.json`. `writeRunRecord(runner, bucket, record)` validates against the run-record schema and writes `_runner/backup/<record.worker>.json`. `writeHeartbeat(runner, bucket, heartbeat)` validates and writes `_runner/backup-heartbeat.json`. All via `uploadBackupObject`.
7. A recorded fake `wrangler d1 export`-style stdout containing `X-Amz-Signature` and `https://x.r2.cloudflarestorage.com/` is passed through the fake runner for an `exportToFile` call, and no `runner.invocations` entry from backup-store helpers contains `X-Amz-` or `r2.cloudflarestorage.com`.

## 3. Read-first list
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (WranglerRunner type, `text`, `exportToFile`)
- `.claude/skills/admin-emdash-fleet/{scripts/libraries/{contracts,halt,fleet}.ts,data/*.schema.json,test/helpers/fake-runner.ts}`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md` (D5, D6, D14), operations probe table rows for r2 object put/get

## 4. Change list and interfaces
Commands (all through the runner, phase string `fleet/backup-store`): `["r2","object","put","<bucket>/<key>","--file",file,"--remote"]`, `["r2","object","get","<bucket>/<key>","--file",tmp,"--remote"]`. Temp files under `os.tmpdir()` mkdtemp, removed in `finally`. sha256 via `node:crypto`. Existing-key check uses `objectExists`. Also edit `scripts/libraries/halt.ts` only to add `BACKUP_KEY_EXISTS`.

## 5. Do-not, reasons, exceptions
- No delete function anywhere: nothing under `sites/` is ever deleted by a script (plan rule). Exception: none.
- Do not edit outside owned paths plus the one `halt.ts` line (parallel units U4, U5 own other paths).
- Do not stage `.claude/settings.json`; stage explicit paths.
- Do not catch broad errors: only `DeployHalt` in `objectExists`.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: no deletes (lock/lifecycle own removal), own paths plus one halt line (parallel conflicts), settings.json untouched, narrow catch only, mismatch over scope change.

## 6. Ordered steps (about 3 files, under 20 turns)
1. `bun install --frozen-lockfile`.
2. Write `test/backup-store.test.ts` using `fakeRunner` for criteria 1 to 7, confirm red.
3. Write `backup-store.ts`, add the code, green.
4. Commit owned paths: `emdash-fleet-backup U3: backup store library`.

## 7. Commands
- `bun test ./.claude/skills/admin-emdash-fleet/test/backup-store.test.ts`
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-emdash-fleet/scripts/libraries/backup-store.ts .claude/skills/admin-emdash-fleet/test/backup-store.test.ts`

## 8. Done-when, evidence and report
Every criterion passes with pasted output, each linked to its test name.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.
