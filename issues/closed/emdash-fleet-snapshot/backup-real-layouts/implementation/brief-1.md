# Brief 1 — U1: by-name D1 export core, halt codes, appRoot, canonicalized compare

Worktree: `/home/ivan/.akrogon/worktrees/framework/backup-real-layouts-u1` (detached at the leaf head). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in that worktree.

## 1. Goal

Build the shared by-name D1 export path both backup and the restore drill will call (plan D1–D4), the `SiteContext.appRoot` the leaf's fleet runners root at (D5), and the `sorted-equal` canonicalization that lets old whole-export backups compare (D6). Leaf: `backup-real-layouts`, issue #196/#197.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/admin-emdash-fleet/test/export-tool.test.ts` passes (canonicalization cases are already on the branch).
2. `bun test ./.claude/skills/admin-emdash-fleet/test/fleet.test.ts` passes (SiteContext shape change must not break existing tests).
3. `bun run skills:typecheck` exits 0.
4. `exportD1ByName` produces a dump holding every table outside `_emdash_fts_*`, `sqlite_*`, `_cf_*`, then the trimmed index and trigger statements; verified indirectly by the tests in criterion 1 and the reviewer's replay (the 5-table `fts-*` recordings answer its exact argv shapes).

## 3. Read-first

- `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts` — sole current user of `runner.exportToFile` for backup.
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — other user (re-export at :220).
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{fleet.ts,contracts.ts,halt.ts,fleet-runner.ts}` — SiteContext, FleetHalt code list.
- `.claude/skills/admin-emdash-fleet/scripts/export-tool.py` — `body()`, `bucket()`, `sorted_equal`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — `runner.json`/`runner.text`/`exportToFile` contract.
- `.claude/skills/admin-emdash-fleet/test/helpers/{fake-runner.ts,fleet-dump.ts}` and `test/export-tool.test.ts` (bottom two tests) — the recorded world and canonicalization expectations.
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/{fts-discover-schema,fts-export-by-name}/` — the exact argv and answers this code must issue (cases.json entries `fts-discover-schema`, `fts-export-by-name`).
- Skill folder `ponytail.md` equivalent: minimum diff, reuse `fleetHalt`, `assertValidSchema`, `parseJson` patterns already in `backup-site.ts`.

## 4. Change list and needed interfaces

Owned paths (no other unit touches them):

- `.claude/skills/admin-emdash-fleet/scripts/libraries/d1-export.ts` — NEW.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/halt.ts` — add 4 codes to `FleetHaltCode`.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts` — `SiteContext.appRoot`.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/contracts.ts` — `appRoot` field on `SiteContext`.
- `.claude/skills/admin-emdash-fleet/scripts/export-tool.py` — canonicalize inside `sorted_equal` only.
- `package.json` — add ` .claude/skills/admin-emdash-fleet/scripts/libraries/d1-export.ts` to the `skills:typecheck` file list (in path order next to the other admin-emdash-fleet script entries).

Interfaces this unit defines (downstream units consume them, keep them stable):

```ts
// scripts/libraries/d1-export.ts
export const exportD1ByName = (runner: WranglerRunner, dbName: string, outFile: string): Promise<void>
// SiteContext gains:
appRoot: string; // site.repo_root when config.worker.repo_subdirectory === "/", else path.join(repo_root, subdirectory)
// FleetHaltCode gains: "EXPORT_SCHEMA_CHANGED" | "EXPORT_UNSUPPORTED_OBJECT" | "SUBFOLDER_LOCKFILE_MISSING" | "DRILL_SEARCH_FAILED"
```

Export algorithm (must match the recorded argv exactly):

1. Discovery: `runner.json(["d1","execute",dbName,"--remote","--json","--command","SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name"], "<phase>/d1-discover", "EMDASH_RESOURCE_CREATE_FAILED")` → parsed as `[{ results: Array<{type,name,tbl_name,sql|null}> }]` (wrangler `--json` reply; take `results` of the first element).
2. Validation: any row with `type === "view"`, or a `table` row whose sql starts `CREATE VIRTUAL TABLE` and whose `name` does not start `_emdash_fts_` → `fleetHalt("EXPORT_UNSUPPORTED_OBJECT", <message containing the object name>, {object_type, object_name})`.
3. `runner.exportToFile(["d1","export",dbName,"--remote","--table",<t1>,...,"--output",outFile], outFile)` where the tables are the discovery rows with `type === "table"` filtered to names not matching `^_emdash_fts_`, `^sqlite_`, `^_cf_` — in discovery order. If the list is empty, skip the export call and create `outFile` empty instead.
4. Second discovery; compare row sets to step 1's; any difference → `fleetHalt("EXPORT_SCHEMA_CHANGED", <message>, {})`.
5. Append after the export file: for each discovery row with `type` in `{"index","trigger"}` whose `sql` is non-null and whose `name` AND `tbl_name` both do not start `_emdash_fts_`: `<sql.trimEnd()>;` + `\n`.

`fleet.ts`: compute `appRoot` inside `resolveSite` (single computation site; `repo_subdirectory` is trusted normalized by the deploy contract — do not re-validate).

`export-tool.py`: in `sorted_equal`, transform each statement via `body()` (existing), plus `rstrip`, plus dropping a ` IF NOT EXISTS` flag on statements whose body starts `CREATE` (`CREATE TABLE`, `CREATE [UNIQUE] INDEX`, `CREATE TRIGGER`, `CREATE VIRTUAL TABLE`), then sort and compare as today. Counts printed unchanged. Do not touch `reorder`, `check`, `media-keys` or the bucket set.

## 5. Do-not, reasons and exceptions

- Do NOT edit `backup-site.ts`, `run-restore-drill.ts`, `run-register.ts`, tests, fixtures or docs — units U2/U3 own them; a consumer-side need you discover returns as a mismatch.
- Do NOT add retry/fallback logic, extra halt codes, or config knobs — the plan locks these names and shapes.
- Do NOT touch `recording-replay.ts`, `fake-runner.ts` or the recording files — moved/declared already.
- Mismatch rule: if a recorded argv shape or an existing interface makes the above impossible, return a mismatch naming the conflict and the smallest brief correction — the exception is a revised brief from A.

## 6. Ordered steps (~5 files, under 25 turns)

1. `halt.ts`: add the four codes.
2. `fleet.ts` + `contracts.ts`: `appRoot`.
3. `d1-export.ts`: implement per section 4 with the codebase's own style (imports of `fleetHalt`, `WranglerRunner` type, `assertValidSchema`/`parseJson` as needed).
4. `export-tool.py`: canonicalization in `sorted_equal`; run `bun test ./.claude/skills/admin-emdash-fleet/test/export-tool.test.ts` — expect all pass including the two criterion-9 cases.
5. `package.json`: add the file to `skills:typecheck`; run `bun run skills:typecheck` — expect 0.
6. Run `bun test ./.claude/skills/admin-emdash-fleet/test/fleet.test.ts` — expect pass.
7. Commit on the detached head: `feat(emdash-fleet): by-name d1 export with schema guard and canonicalized sorted-equal`.

## 7. Commands

- `bun test ./.claude/skills/admin-emdash-fleet/test/export-tool.test.ts`
- `bun test ./.claude/skills/admin-emdash-fleet/test/fleet.test.ts`
- `bun run skills:typecheck`

Try `akrogon run-check --name <label> -- <cmd>` for kept output; if the detached worktree makes it error, run the bare command and paste tail output into your report.

## 8. Done-when, evidence and report

The three commands pass on your commit; export-tool criterion-9 cases green; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
