# Brief 2 — U2: backup by-name export + repo_subdirectory manifest reads

Worktree: `/home/ivan/.akrogon/worktrees/framework/backup-real-layouts-u2` (detached at the lane head, which already holds the landed U1 export core). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in that worktree.

## 1. Goal

`backup-site.ts` exports the database through `exportD1ByName` and reads `package.json`/`bun.lock` inside `worker.repo_subdirectory` at the deployed commit (plan D1, D5; criteria 1, 2, 5). `run-register.ts`'s runner roots at `site.appRoot` like every other fleet runner for the site.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/admin-emdash-fleet/test/backup-site.test.ts` passes — including the new cases: by-name argv + appended SQL (c1), `EXPORT_SCHEMA_CHANGED` / `EXPORT_UNSUPPORTED_OBJECT` before upload (c2), subfolder versions + `lockfile_sha256` and `SUBFOLDER_LOCKFILE_MISSING` (c5).
2. `bun test ./.claude/skills/admin-emdash-fleet/test/fleet.test.ts` and `register.test.ts`, `run-backup.test.ts` still pass.
3. `subroutines/phases/backup.md` rewritten for the new flow (step 2 by-name export + schema guard, step 8 subfolder reads, new halt codes).

## 3. Read-first

- `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts` — the file you edit.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/d1-export.ts` — NEW landed module: `exportD1ByName(runner, dbName, outFile)`.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{contracts.ts,fleet.ts,halt.ts}` — `SiteContext.appRoot`, `BackupSiteContext`, `SUBFOLDER_LOCKFILE_MISSING`.
- `.claude/skills/admin-emdash-fleet/scripts/run-register.ts` — `createFleetRunner(ctx.account, false, repoRoot)` at :116 → `ctx.appRoot`.
- `.claude/skills/admin-emdash-fleet/test/backup-site.test.ts` — the expectations; `ctx()` now passes `subdirectory`.
- `subroutines/phases/backup.md` — the doc you update.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts`
- `.claude/skills/admin-emdash-fleet/scripts/run-register.ts`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/backup.md`

Landed interfaces to use (already on the branch): `exportD1ByName`, `SiteContext.appRoot`, `FleetHaltCode` incl. `SUBFOLDER_LOCKFILE_MISSING`, `EXPORT_SCHEMA_CHANGED`, `EXPORT_UNSUPPORTED_OBJECT`, `DRILL_SEARCH_FAILED`.

Edits in `backup-site.ts`:

1. `BackupSiteContext` gains `subdirectory: string`; `backupContext` fills it from `site.config.worker.repo_subdirectory`.
2. `createBackup` replaces `runner.exportToFile(["d1","export",...,"--output",exportFile], exportFile)` with `await exportD1ByName(runner, ctx.d1DatabaseName, exportFile)`. Nothing else about the export block changes: upload, sha256 and `media-keys` all read `exportFile` afterwards.
3. `gitShow` paths: at the `gitShow` call sites compute `sub === "/" ? name : \`${sub}/${name}\`` for `package.json` and `bun.lock`. Keep `ctx.repoRoot` as the git cwd.
4. A `gitShow` failure on `bun.lock` when `ctx.subdirectory !== "/"` rethrows as `fleetHalt("SUBFOLDER_LOCKFILE_MISSING", <message naming `<sub>/bun.lock`>, {commit, file: "<sub>/bun.lock"})` — catch only the `DEPLOYED_COMMIT_MISSING_LOCALLY` FleetHalt for that one call, never swallow other errors. The root `bun.lock` must never be read in its place. `package.json` stays `DEPLOYED_COMMIT_MISSING_LOCALLY`.
5. `runBackupSite` and `refuseSite`: `createFleetRunner(site.account, false, site.appRoot)` (replacing `repoRoot`); `gitLocalTipAt` keeps `repoRoot`.
6. `run-register.ts` line ~116: `createFleetRunner(ctx.account, false, ctx.appRoot)`.

`backup.md`: step 2 becomes the by-name export path (sqlite_master read → one `d1 export --table` call → second read, `EXPORT_SCHEMA_CHANGED` on drift, `EXPORT_UNSUPPORTED_OBJECT` naming the object on a view or non-FTS virtual table, index/trigger SQL appended trimmed). Step 8 notes subfolder manifest reads and `SUBFOLDER_LOCKFILE_MISSING`. Halts listing gains the new codes that can surface from backup (`EXPORT_SCHEMA_CHANGED`, `EXPORT_UNSUPPORTED_OBJECT`, `SUBFOLDER_LOCKFILE_MISSING`).

## 5. Do-not, reasons and exceptions

- Do NOT edit `d1-export.ts`, `fleet.ts`, `contracts.ts`, `halt.ts`, `export-tool.py`, `package.json` — U1 owns them; a defect there returns as a mismatch.
- Do NOT edit test files or fixtures — planned tests are locked; a wrong or red one returns as a mismatch.
- Do NOT add a manifest field or change `_schema_version` — plan D11 forbids it.
- Do NOT re-validate `repo_subdirectory` — trusted normalized by the deploy contract.
- Mismatch rule: conflicting requirement or impossible interface → return a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps (~3 files, under 20 turns)

1. `backup-site.ts` edits per section 4.
2. `run-register.ts` runner root.
3. `bun test ./.claude/skills/admin-emdash-fleet/test/backup-site.test.ts` — all pass.
4. `bun test ./.claude/skills/admin-emdash-fleet/test/fleet.test.ts ./.claude/skills/admin-emdash-fleet/test/register.test.ts ./.claude/skills/admin-emdash-fleet/test/run-backup.test.ts` — pass.
5. `backup.md` rewrite.
6. Commit: `feat(emdash-fleet): backup exports by name and reads the repo_subdirectory manifest inputs`.

## 7. Commands

- `bun test ./.claude/skills/admin-emdash-fleet/test/backup-site.test.ts`
- `bun test ./.claude/skills/admin-emdash-fleet/test/fleet.test.ts ./.claude/skills/admin-emdash-fleet/test/register.test.ts ./.claude/skills/admin-emdash-fleet/test/run-backup.test.ts`

Try `akrogon run-check --name <label> -- <cmd>`; if it errors in the detached worktree, run the bare command and paste tail output.

## 8. Done-when, evidence and report

backup-site.test.ts fully green including the c1/c2/c5 cases; sibling files still green; doc updated; commit on the detached head.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
