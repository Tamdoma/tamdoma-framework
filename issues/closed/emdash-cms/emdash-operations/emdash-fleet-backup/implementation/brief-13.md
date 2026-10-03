# Brief U13: a static rollback keeps its failure report (review B finding F5, retained after round 1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u13 (detached at leaf head `f19bbd933`). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Review B F5. A registered site whose project later restores a schema-valid static deploy profile has no `worker.emdash` block (the project-deploy schema requires it only for runtime `emdash`). `refuseSite` in `scripts/backup-site.ts` reads `site.config.worker.emdash?.alert_inbox`, finds none and rethrows the `RUNTIME_NOT_EMDASH` refusal. The CLI exits 1 with no result line, no failed run record and no alert, and `run-backup.ts` omits the site from the account heartbeat. Required (per-site failure reporting rule, U6 heartbeat accounting): this site gets its failed run record, one alert and a failed `SiteResult`, and is listed as failed in its heartbeat.

The identity already exists: the site was registered, so its prior run record `_runner/backup/<worker>.json` in the backup bucket holds `alert_inbox` (see `BackupRunRecord` in `scripts/libraries/contracts.ts`). Do not invent an inbox.

## 2. Acceptance criteria
1. `refuseSite` takes the alert inbox from the current config when `worker.emdash.alert_inbox` exists, otherwise from the prior run record of the same worker in the backup bucket (`_runner/backup/<worker>.json`, parsed once at the boundary with the existing run-record schema, the same way `scripts/run-restore-drill.ts` `newestManifestKey` parses it). With an inbox from either source it writes the failed run record, one alert and returns the failed `SiteResult`, exactly as it does today for the config-inbox case.
2. When neither source gives an inbox (no `worker.emdash` block and no prior run record in the bucket) the original refusal propagates unchanged. A read failure other than "the record does not exist" is not swallowed.
3. The new failed run record keeps the same `alert_inbox`, so the next refusal still finds it.
4. Test, red first then green: extend the F5 real-CLI test in `test/run-backup.test.ts` (`describe("static rollback refusal (F5)"`) with the original case: a schema-valid static profile with NO `worker.emdash` block and a prior run record in the fake store carrying the inbox. Expected: failed run record, one alert to that inbox, failed `SiteResult`, and `runBackup` writes a heartbeat listing the site as failed. Add one case for criterion 2 (no block, no prior record: the refusal propagates, exit non-zero, no alert written). Reuse the existing helpers in that file (`staticClientRepo`, the fake store). No new test file.
5. `subroutines/phases/backup.md`: the Rules line (line 47) and the "On any failure" sentence say the inbox comes from `worker.emdash.alert_inbox`, or for a registered site whose config lost that block from its prior run record. Remove the clause "(when the config keeps `worker.emdash.alert_inbox`)". Keep the remaining text.

## 3. Read-first list
- `scripts/backup-site.ts` (`refuseSite`, `recordFailure`, `main`), `scripts/libraries/backup-store.ts` (`readBackupObject`, `objectExists`), `scripts/run-restore-drill.ts` lines 120 to 135 (the run-record read pattern), `scripts/libraries/fleet.ts` (`resolveSite`, `runtimeRefusal`, `SiteContext`), `scripts/libraries/contracts.ts` (`BackupRunRecord`, `runRecordSchema` import path), `test/run-backup.test.ts` lines 196 to end, `subroutines/phases/backup.md` lines 44 to 50
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Review B text: `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/review-B.md` section "F5 retained"

## 4. Change list and interfaces
- Needs no output from another unit. Lands independently of U14.
- Own paths: `scripts/backup-site.ts`, `scripts/libraries/backup-store.ts` (only if you add a small `readRunRecord(runner, bucket, worker)` reader that `run-restore-drill.ts` and `run-register.ts` could share, but do NOT edit those two files), `test/run-backup.test.ts`, `test/backup-site.test.ts` (only if needed), `subroutines/phases/backup.md`.
- Shared test resource: none live. Tests use temp dirs and the fake store already in the test files.
- `refuseSite` becomes async and decides the inbox before building the `SiteIdentity`. Prefer one single-purpose helper for the prior-record read over a flag.

## 5. Do-not, reasons and exceptions
- Do not invent or default an inbox (no placeholder address, no operator email). A wrong recipient hides a failure. Exception: none.
- No fallback chain beyond: config inbox, then the site's own prior run record, then the original refusal. Exception: none.
- Do not edit `run-restore-drill.ts`, `run-register.ts`, `contracts.ts`, the manifest schema or `test/restore-drill.test.ts` (U14 owns the manifest work, and those two scripts are out of scope). Exception: a revised brief from A.
- Do not edit L8 or L4 files (`.claude/extensions/**`, `.claude/skills/dev-build-emdash/**`, `.claude/skills/dev-cf-workers-deploy/**`), `design.md`, `plan.md`, or anything under `issues/`.
- No `time-travel restore` string, no `git fetch`, no delete under `sites/`. Synthetic values only. Never open or print `.env` files.
- Do not stage `.claude/settings.json`. Stage explicit paths. Add no co-author line to commit messages.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: inbox from config then prior run record then original refusal, no invented inbox, no edits to drill/register/schema/L8/L4/issues, synthetic data, settings.json untouched, no co-author, mismatch over scope change.

## 6. Ordered steps
Advisory size: about 4 files, 20 turns or fewer.
1. Write the two tests of criterion 4 first. See them fail on current code, paste the red output.
2. Implement criterion 1 to 3 in `backup-site.ts` (and the optional reader in `backup-store.ts`).
3. Update `backup.md` (criterion 5).
4. Run section 7 commands. Commit only your chunk with explicit paths: `git commit -m "emdash-fleet-backup U13: a static rollback keeps its failure report"`.

## 7. Commands
Install first: `bun install --frozen-lockfile`.
- `bun test ./.claude/skills/admin-emdash-fleet/test` (leading `./` is required).
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- Typecheck of touched files: `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun <touched .ts files>`

## 8. Done-when, evidence and report
Criteria 1 to 5 hold, red then green evidence for the two tests is pasted, the suite is green, the commit ID is returned. Report these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
