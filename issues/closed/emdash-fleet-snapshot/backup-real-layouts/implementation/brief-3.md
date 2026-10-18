# Brief 3 — U3: drill shared re-export, search step, repo_subdirectory workdir

Worktree: `/home/ivan/.akrogon/worktrees/framework/backup-real-layouts-u3` (detached at the lane head, which already holds the landed U1 export core). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in that worktree.

## 1. Goal

`run-restore-drill.ts` re-exports through `exportD1ByName` (criterion 3), gains the post-deploy search step that proves a searchable collection's entry is found and stays findable after an SQL edit (criterion 4), and runs install/config/build/deploy inside `<worktree>/<repo_subdirectory>` (criterion 6). Criterion 9 passes via the landed canonicalization.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` passes — including: two discovery reads + one `--table` export on the drill D1 (c3); `evidence.search` outcomes `passed` / `search not checked` and `DRILL_SEARCH_FAILED` on a 200-without-entry or non-200 answer (c4); `buildCwds`/`deployRoots` = `<worktree>/website` with `repoSubdirectory: "website"` and worktree root with `"/"` (c6); old whole export restores with `sorted_equal` pass and `RESTORE_COMPARE_FAILED` on a real difference (c9).
2. `subroutines/phases/restore-drill.md` and `test/fixtures/README.md` updated.
3. No test or fixture edits — they are locked.

## 3. Read-first

- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — the file you edit.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/d1-export.ts` — `exportD1ByName(runner, dbName, outFile)`.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{contracts.ts,fleet.ts,halt.ts}` — `SiteContext.appRoot`, `DRILL_SEARCH_FAILED`.
- `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` — expectations: `knobs.exportBody`, `world.searchFetches`, `world.editedSql` (file basename `edit.sql`), `world.buildCwds`, `world.deployRoots`, `evidence.search` shape `{collection, entry_id?, outcome: "passed" | "search not checked", detail?}`.
- `.claude/skills/admin-emdash-fleet/test/fixtures/export-by-name.sql` — the test world: `blog` has `search_config {"enabled":true}`, `_emdash_fields` marks `title`/`excerpt` searchable, `ec_blog` row `b1` is `published`.
- `subroutines/phases/restore-drill.md`, `test/fixtures/README.md` — docs you update.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/restore-drill.md`
- `.claude/skills/admin-emdash-fleet/test/fixtures/README.md`

Edits in `run-restore-drill.ts`:

1. `DrillInput` gains `repoSubdirectory: string`; `main()` passes `ctx.config.worker.repo_subdirectory` and builds `runner`/`deployRunner` with `createFleetRunner(ctx.account, false, ctx.appRoot)` for the main runner (`deployRunner` keeps taking the dir arg).
2. After `git worktree add`, `const appDir = input.repoSubdirectory === "/" ? worktree : path.join(worktree, input.repoSubdirectory)`. `bun install`, the `wrangler.jsonc` write, `buildArgs(input.buildCommand)` build, `assertEmdashDeployedConfig` and `deps.deployRunner(appDir)` all run in `appDir`.
3. Re-export: replace `deps.runner.exportToFile(["d1","export",name,"--remote","--output",reexport], reexport)` with `await exportD1ByName(deps.runner, name, reexport)`.
4. Search step after the media check, before `workerSettings`:
   - Load `backupExport` into `new Database(":memory:")` from `bun:sqlite` via `db.exec(readFileSync(backupExport, "utf8"))` — local bytes only, no Wrangler call.
   - For each `_emdash_collections` row whose `search_config` parses to an object with `enabled === true`: searchable fields = `SELECT slug FROM _emdash_fields WHERE collection_id = <id> AND searchable = 1`; entry = first `ec_<slug>` row `status = 'published' AND deleted_at IS NULL` (deterministic pick, e.g. `ORDER BY id LIMIT 1`); word = longest `[\p{L}\p{N}]{4,}` token across that entry's searchable-field values.
   - Missing tables, no fields, no entry or no word → push `{collection: slug, outcome: "search not checked", detail: <reason>}` to the search list; never throws.
   - Otherwise `fetchUntilOk(deps, siteUrl + "/_emdash/api/search?q=" + encodeURIComponent(word))`; non-200 result or a 200 whose `data.items` lacks `{collection: slug, id: entry.id}` → `fleetHalt("DRILL_SEARCH_FAILED", <message naming collection/entry/word>, {collection, entry_id, word})`.
   - Write `path.join(tmp, "edit.sql")`: `UPDATE "ec_<slug>" SET "<field>" = '<old> drill<TS>' WHERE "id" = '<id>';` — the field is the one the word came from, single quotes doubled, `drill<TS>` = `drill` + `ts` (e.g. `drill20261002T040000Z`, unique per run and a single FTS token). Then `deps.runner.text(["d1","execute",name,"--remote","--file",editFile,"--yes"], PHASE, "EMDASH_RESOURCE_CREATE_FAILED")` and require `q=drill<TS>` to return the same `{collection,id}`; failure → `DRILL_SEARCH_FAILED`.
   - Success → `{collection: slug, entry_id: <id>, outcome: "passed"}`.
   - `DrillEvidence` gains `search: Array<{collection: string; entry_id?: string; outcome: "passed" | "search not checked"; detail?: string}> | null` initialized `null`; `record({search: list})` after the step completes.
   - Wrap the per-collection dump queries so a missing `_emdash_fields`/`ec_<slug>` table yields "search not checked" rather than a crash.
5. `DrillInput` doc comment/javadoc style matches the file; no other interface changes.

`restore-drill.md`: step 3 notes `bun install` inside `<worktree>/<repo_subdirectory>`; step 5 becomes the shared by-name export path (schema reads + `--table` export + appended index/trigger SQL, canonicalized `sorted-equal` handles pre-change backups); step 8/9 note the appDir config write/build/deploy and pin check following the app folder; add a step for the search check (`GET /_emdash/api/search?q=<word>` requires the known entry, SQL edit must find it, `DRILL_SEARCH_FAILED`; "search not checked" is recorded, never counted as passed). Halts section gains `EXPORT_SCHEMA_CHANGED`, `EXPORT_UNSUPPORTED_OBJECT`, `DRILL_SEARCH_FAILED`.

`test/fixtures/README.md`: add an `export-by-name.sql` section — 5-collection by-name-format world (`CREATE TABLE` bare), blog search-enabled with two searchable fields and one published entry holding a literal `_emdash_fts_` string, used with `test/helpers/fleet-dump.ts` `APPENDED_SQL`/`withAppended`/`canonicalizeDump`/`withDiscoverRows`.

## 5. Do-not, reasons and exceptions

- Do NOT edit `d1-export.ts`, `export-tool.py`, `fleet.ts`, `contracts.ts`, `halt.ts`, `backup-site.ts`, tests or fixtures — locked to other units or the plan.
- Do NOT fetch the search API with auth or admin calls — the endpoint is anonymous.
- Do NOT add retries to `d1 execute` or change cleanup — out of scope.
- Mismatch rule: conflicting requirement or impossible interface → return a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps (~3 files, under 25 turns)

1. `run-restore-drill.ts` edits per section 4.
2. `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` — all pass (37 tests).
3. Docs: `restore-drill.md`, `test/fixtures/README.md`.
4. Commit: `feat(emdash-fleet): drill re-exports by name, checks search after deploy, honors repo_subdirectory`.

## 7. Commands

- `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts`

Try `akrogon run-check --name <label> -- <cmd>`; if it errors in the detached worktree, run the bare command and paste tail output.

## 8. Done-when, evidence and report

restore-drill.test.ts fully green including c3/c4/c6/c9 cases; docs updated; commit on the detached head.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
