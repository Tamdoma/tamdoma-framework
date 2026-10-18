# Plan: backup-real-layouts

One leaf covering #196 (FTS-safe D1 backup export) and #197 (`worker.repo_subdirectory`). Debate off: synthesized directly from brief and design.

## Read-first

- `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts` — createBackup flow, `gitShow`, `backupContext`.
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — runDrill steps, evidence, cleanup.
- `.claude/skills/admin-emdash-fleet/scripts/export-tool.py` — statement splitter, buckets, `sorted-equal`.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{fleet,contracts,halt,fleet-runner}.ts` — SiteContext, resolveSite, FleetHalt codes, pin check.
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` + `test/{backup-site,restore-drill,export-tool}.test.ts` — replay world.
- `.claude/skills/_shared/scripts/recording-replay.ts` — argv-pattern matching, case/file_targets mechanics.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — runner contract, `exportToFile`, `runner.json`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`normalizeRepoSubdirectory`, `:398-407`) — normalized `/` or repo-relative folder.
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — `startLocalEmDash` (local wrangler config under `.emdash/`).
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — `createFixtureRoot`.
- `.claude/skills/dev-build-astro/test/emdash-kit/site` — kit site, emdash 1.0.1, wrangler 4.143.1 pin; `seed/seed.json` for the live run's search-enabled source.
- `node_modules/emdash/src/search/fts-manager.ts` — `search_config` `{enabled:true}`, `getSearchableFields` = `_emdash_fields.searchable=1`, FTS naming `_emdash_fts_<slug>`.
- `issues/chart/emdash-fleet-snapshot/recordings/wrangler-4.143.1/emdash/` — three door captures to move into `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/`.
- `learnings/LESSONS.md` — UTC evidence timestamps; backward-compatible manifest reads.

## Decisions

D1. **Shared export path.** New `scripts/libraries/d1-export.ts` exports `exportD1ByName(runner, dbName, outFile)`. It runs discovery (below), validates, calls `runner.exportToFile(["d1","export",db,"--remote","--table",<t1>,..., "--output", outFile])` once with every kept table sorted as discovery returns them, re-runs discovery, compares the two `sqlite_master` row sets, and appends the index/trigger statements. `backup-site.ts` and `run-restore-drill.ts` both call it. No other call site issues `d1 export`.

D2. **Discovery.** `runner.json(["d1","execute",db,"--remote","--json","--command","SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name"])` — the recorded SQL text verbatim. Reply is `[{results: Row[]}]`; `Row = {type,name,tbl_name,sql|null}`. Kept tables: `type === "table"` and name matches none of `^_emdash_fts_`, `^sqlite_`, `^_cf_` (covers FTS shadows and `_cf_KV`). Halt `EXPORT_UNSUPPORTED_OBJECT` naming `{type,name}` on `type === "view"` or on a `table` row whose SQL starts `CREATE VIRTUAL TABLE` and whose name is outside `_emdash_fts_`. Appended statements: `type in {index,trigger}`, `sql` non-null, and both `name` and `tbl_name` outside `_emdash_fts_` (keeps `sqlite_autoindex_*` out via null sql); appended after the export as `<sql.trimEnd()>;` one per line.

D3. **Schema-change guard.** After the export, discovery runs again; any difference in the two row sets halts `EXPORT_SCHEMA_CHANGED` before upload (halt thrown inside `exportD1ByName`, so nothing after it runs). Difference = serialized row tuples unequal.

D4. **New FleetHalt codes**: `EXPORT_SCHEMA_CHANGED`, `EXPORT_UNSUPPORTED_OBJECT`, `SUBFOLDER_LOCKFILE_MISSING`, `DRILL_SEARCH_FAILED`. Documented in the two subroutine phase docs.

D5. **Repo subdirectory.** `SiteContext` gains `appRoot` = `site.repo_root` when `config.worker.repo_subdirectory === "/"`, else `path.join(site.repo_root, repo_subdirectory)`. The config value is trusted normalized per the deploy contract. Every `createFleetRunner(account, false, ...)` for the site uses `appRoot`: `backup-site.ts` runner, `refuseSite`, `run-register.ts` connect runner, `run-restore-drill.ts` main runner. The pin check therefore runs in the app folder. `BackupSiteContext` gains `subdirectory` (normalized value); `gitShow` paths become `sub === "/" ? f : `${sub}/${f}`` for `package.json` and `bun.lock`. A `bun.lock` miss in a subfolder halts `SUBFOLDER_LOCKFILE_MISSING` (no root fallback); `package.json` stays `DEPLOYED_COMMIT_MISSING_LOCALLY`. Repo-root git commands (`git show`, `rev-list`, `cat-file`, worktree add/remove) keep `repoRoot` as cwd.

D6. **Old-format comparison.** `export-tool.py sorted-equal` canonicalizes each parsed statement before sorting: `body()` + rstrip + strip a ` IF NOT EXISTS` flag on `CREATE` statements only. An old whole export (`CREATE TABLE IF NOT EXISTS`, tab-terminated index SQL) loads verbatim into SQLite; `sqlite_master` stores exactly the canonical form, so the by-name re-export emits it — the canonicalized sets are equal. Same-format dumps are already canonical, so criterion 3 is unchanged in effect. A real data or schema difference still differs after canonicalization. `reorder`, `check`, `media-keys` are untouched (accepted statement set unchanged).

D7. **Drill search step.** After the media check and before `workerSettings`, `runDrill` loads the already-downloaded `backupExport` bytes into `bun:sqlite` `:memory:` (no Wrangler call). For each `_emdash_collections` row whose `search_config` parses to `{enabled:true}`: fields = `_emdash_fields` rows with `collection_id` = that collection and `searchable = 1`; entry = first `ec_<slug>` row with `status = 'published'` and `deleted_at IS NULL`; word = longest `[\p{L}\p{N}]{4,}` token of the entry's first non-empty field value. Any missing table, no searchable field, no entry or no word records `{collection, outcome:"search not checked", detail}` in `evidence.search` and is not counted as passed. Otherwise `fetchUntilOk(siteUrl + "/_emdash/api/search?q=" + word)`; a non-200 result or a JSON `data.items` without `{collection: slug, id: entry.id}` halts `DRILL_SEARCH_FAILED`. Then write `edit.sql` (`UPDATE "ec_<slug>" SET "<field>" = '<word> drill<TS>' WHERE "id" = '<entry.id>';`, single-quote escaping by doubling), run `d1 execute <drillDb> --remote --file edit.sql --yes` on `deps.runner`, and require the same entry for `q=drill<TS>`. `evidence.search` row becomes `{collection, entry_id, outcome:"passed"}`.

D8. **Drill subfolder.** `DrillInput` gains `repoSubdirectory`; `appDir = sub === "/" ? worktree : path.join(worktree, sub)`. `bun install`, `wrangler.jsonc` write, build, `assertEmdashDeployedConfig` and `deployRunner(appDir)` all use `appDir`. The deploy runner's pin check follows. Evidence `resources.worktree` stays the worktree root.

D9. **Recordings.** Move `fts-discover-schema`, `fts-export-by-name`, `fts-execute-restore` unchanged into `dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/`. `cases.json` additions:
- `fts-discover-schema`: `["d1","execute","{db}","--remote","--json","--command","SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name"]` (literal SQL, `{db}` slot).
- `fts-export-by-name`: `["d1","export","{db}","--remote","--table","{t1}","--table","{t2}","--table","{t3}","--table","{t4}","--table","{t5}","--output","{dest}"]`, `file_targets: [{flag:"--output", file:"files/export.sql"}]`.
- `fts-execute-restore`: `["d1","execute","{db}","--remote","--file","{sql}","--yes"]`, `file_targets: [{flag:"--file", file:"files/reordered.sql"}]`. Never replayed in tests (`p3-d1-execute-ordered` covers the argv); dormant documentation.
Pattern length matching makes the by-name case replay only the recorded 5-table argv; offline tests use that world.

D10. **Fixtures.** New `test/fixtures/export-by-name.sql`: a by-name-format dump (bare `CREATE TABLE`, no `IF NOT EXISTS`) of a 5-collection world shaped like the recording — `_emdash_collections` (blog `search_config {"enabled":true}`, plus one collection with search off), `media_folders`, `media` (with `content_hash`), `ec_blog` (one published row holding a literal `_emdash_fts_` string in a searchable text field), `_emdash_fields` (two blog fields `searchable=1`, one for the other collection `searchable=0`), plus `audit_log`. FK from `_emdash_fields` to `_emdash_collections` stays valid so `check` passes. New `test/helpers/fleet-dump.ts`: `APPENDED_SQL` (the two canonical statements from the `fts-discover-schema` recording: `idx_ec_blog_status`, `audit_blog_insert`), `withAppended(text)`, `canonicalize(text)` (strip `IF NOT EXISTS`, rstrip before `;` — mirrors export-tool; comment cites it). `export-raw.sql` stays untouched as the old-format fixture for criterion 9.

D11. **Old-manifest compatibility.** No manifest field added, `_schema_version` stays `1.0.0`, so pre-change manifests keep reading as today. (Design's open question resolved: the drill takes the subfolder from `deploy.yaml`, not the manifest.)

D12. **Live run (criteria 7–8).** New `test/live-probe.ts`, run once by A under the grant after product code lands, results into `implementation/report.md` (not a check). Steps, in order (each consumes the previous output):
1. `createFixtureRoot` the kit site; edit `seed/seed.json` copy to add `"search"` to the blog collection's `supports` and `searchable: true` on title and excerpt; `startLocalEmDash`; EmDash seeds `search_config`, `_emdash_fields` and FTS objects on Miniflare.
2. Insert one published `ec_blog` row via `wrangler d1 execute <localId> --local --config <siteRoot config copy>` and content-API-free SQL (the FTS triggers populate the index); verify `GET /_emdash/api/search?q=<word>` returns it; `stop()`.
3. `wrangler d1 export --local --config <siteRoot config> --output seed.sql` (whole local export, `IF NOT EXISTS` format) — prep, not the code under test.
4. Fleet runner via `createFleetRunner(account, false, fixtureDir)` (pin matches kit's wrangler 4.143.1); `d1 create probe-<yyyymmdd>-fleet-src`; `d1 execute --remote --file reordered(seed.sql)`; whole `d1 export --remote --output` into `older-format.sql` (pre-FTS bytes = old backup format); then inject EmDash's real FTS DDL by re-reading the local DB's `sqlite_master` `_emdash_fts_*` rows and executing them `--remote` on src.
5. `exportD1ByName` on src → `backup.sql`; assert no `_emdash_fts_` statement, sqlite_master unchanged, `_cf_KV` excluded. `sqlite_master` reads through the same runner.
6. `d1 create ...-fleet-restore`; `export-tool reorder`+`check` on `backup.sql`; `d1 execute --remote --file`; `exportD1ByName` on restore → `reexport.sql`; `sorted-equal backup.sql reexport.sql` must pass.
7. `d1 create ...-fleet-restore-old`; `reorder`+`check` on `older-format.sql`; `d1 execute --remote --file`; `exportD1ByName` → `reexport-old.sql`; `sorted-equal older-format.sql reexport-old.sql` must pass (proves D6 live).
8. Criterion 8: fresh local D1 — copy `renderLocalWranglerConfig` output to `<fixtureDir>/wrangler.local-cli.jsonc`, `wrangler d1 execute --local --config wrangler.local-cli.jsonc --file reordered(backup.sql)`, `startLocalEmDash`, fetch search for the known word (entry found), `d1 execute --local --file` an UPDATE writing a new word, fetch new word (found) and old word (absent); `stop()`.
9. `d1 delete -y` all three databases, `d1 list --json` read-back clean of `probe-<yyyymmdd>-fleet-*`; fixture disposed; UTC times, names, IDs and outcomes written to `implementation/report.md`.
Run via `bun --env-file=<framework>/.env .claude/skills/admin-emdash-fleet/test/live-probe.ts` with `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`/`TAMDOMA_CF_ACCOUNT_ID` mapping to `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` for the runner's account object.

D13. **Verification additions.** `skills:typecheck` in `package.json` gains `scripts/libraries/d1-export.ts`. `live-probe.ts` is not added (imports `.mjs`/`bun:sqlite` under bun runtime, matching how `emdash-kit/*.test.ts` are also not in the list).

D14. **Docs.** `subroutines/phases/backup.md` step 2 rewritten (by-name export, schema guard, unsupported-object halt, subfolder manifest reads, new codes). `subroutines/phases/restore-drill.md`: steps 3/5/8 rewritten (appDir, shared export path, canonicalized comparison, search step), Halts section gains the four codes, evidence section gains `search`. `SKILL.md` summary line stays accurate (no change needed — no new behavior is claimed beyond what it covers). `test/fixtures/README.md` gains an `export-by-name.sql` section.

## Interfaces

- `exportD1ByName(runner: WranglerRunner, dbName: string, outFile: string): Promise<void>` — `scripts/libraries/d1-export.ts`.
- `SiteContext.appRoot: string`; `BackupSiteContext.subdirectory: string`; `DrillInput.repoSubdirectory: string`; `DrillEvidence.search: Array<{collection: string; entry_id?: string; outcome: "passed" | "search not checked"; detail?: string}> | null`.
- Halt codes in `scripts/libraries/halt.ts`: `EXPORT_SCHEMA_CHANGED`, `EXPORT_UNSUPPORTED_OBJECT`, `SUBFOLDER_LOCKFILE_MISSING`, `DRILL_SEARCH_FAILED`.
- `runDrill` search helpers stay file-local; dump parsing uses `bun:sqlite` in-process.

## Units

| Unit | Owns | Needs |
|---|---|---|
| U1 export core | `scripts/libraries/d1-export.ts` (new), `scripts/libraries/halt.ts`, `scripts/libraries/fleet.ts`, `scripts/libraries/contracts.ts` (SiteContext), `scripts/export-tool.py`, `data/recordings/wrangler-4.143.1/emdash/{fts-*,cases.json}`, `test/fixtures/export-by-name.sql`, `test/helpers/fleet-dump.ts`, `test/export-tool.test.ts` additions, `package.json` (typecheck list) | — |
| U2 backup + subfolder manifest | `scripts/backup-site.ts`, `scripts/run-register.ts`, `test/backup-site.test.ts`, `test/fleet.test.ts` (appRoot), `subroutines/phases/backup.md` | U1 |
| U3 drill + search + subfolder | `scripts/run-restore-drill.ts`, `test/restore-drill.test.ts`, `subroutines/phases/restore-drill.md`, `test/fixtures/README.md` | U1 |
| U4 live proof (A-run, sequential after land) | `test/live-probe.ts`, `implementation/report.md` (leaf folder) | U1, U2, U3 |

Waves: W1 = {U1}; W2 = {U2, U3} (disjoint paths, disjoint test files, shared only via landed U1); W3 = {U4} — A runs it in the implement pass against landed code. U2/U3 each need U1's codes and export path first, so they cannot share W1.

Docs touched: `subroutines/phases/backup.md`, `subroutines/phases/restore-drill.md`, `test/fixtures/README.md`. No human doc under `docs/` describes the export flow at this level.

## Criterion → proof

| # | Observation | Before → after | Fails on | Proof command | Size | Rerun when |
|---|---|---|---|---|---|---|
| 1 | `backupSite` stores dump bytes in the fake R2 store; export argv carries `--table` per discovery table; no whole-export argv exists | whole `d1 export` → by-name + appended index/trigger SQL | dump with FTS DDL/INSERT, missing index/trigger statements, lost literal `_emdash_fts_` content row | `akrogon run-check --name c1 -- bun test ./.claude/skills/admin-emdash-fleet/test/backup-site.test.ts` | seconds | backup-site.ts, d1-export.ts, recordings |
| 2 | `backupSite` result `failed` + run record error code; no manifest put, no export upload put | unchecked → `EXPORT_SCHEMA_CHANGED` / `EXPORT_UNSUPPORTED_OBJECT` | silent schema drift, view/virtual table reaching upload or `export-tool` | same `c1` command | seconds | d1-export.ts |
| 3 | `runDrill` evidence `sorted_equal a==b` with the re-export issued through the shared path (discovery argv ×2 + by-name argv observed in runner calls) | inline whole re-export → shared by-name path | bypassed export path, missing appended statements in re-export | `akrogon run-check --name c3c4c6c9 -- bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` | seconds | run-restore-drill.ts, d1-export.ts |
| 4 | `evidence.search` outcomes + runner `d1 execute` edit call + `fetchUrl` search requests | absent → per-collection pass/not-checked/fail | 200-without-entry passing, not-checked counted as passed, missing edit call | `c3c4c6c9` | seconds | run-restore-drill.ts |
| 5 | manifest `emdash_version`, `emdash_cloudflare_version`, `lockfile_sha256` from `website/`; `SUBFOLDER_LOCKFILE_MISSING` when `website/bun.lock` absent; root `bun.lock` never read | root manifest reads fail `DEPLOYED_COMMIT_UNVERIFIED` → subfolder reads | wrong versions/hash recorded, silent root fallback | `c1` | seconds | backup-site.ts, fleet.ts |
| 6 | `deps.build` cwd and `deployRunner()` argument = `<worktree>/website`; wrangler.jsonc written there | worktree-root paths → `appDir` paths | install/build/config/deploy at wrong cwd; pin check in wrong folder | `c3c4c6c9` | seconds | run-restore-drill.ts |
| 7 | `implementation/report.md`: live `exportD1ByName` on a real search-enabled D1, load + re-export + sorted-equal pass; old whole export loaded + compared; all DBs deleted and read back absent | none → real-account proof | real D1 behavior diverging from recordings (then chart finding + fail) | live run, once, via `akrogon run-check --name live-probe` | minutes | code under test changes; grant: 3 runs max |
| 8 | `report.md`: kit site on the criterion-7 dump finds entry by old and new words, not old word after edit | none → real EmDash rebuild proof | FTS rebuild or trigger sync broken | same live run (consumes its dump) | minutes | code under test changes |
| 9 | drill passes with `export-raw.sql` seeded backup + canonicalized re-export body; `RESTORE_COMPARE_FAILED` on a genuine difference | `CREATE TABLE IF NOT EXISTS` and tab-trim differences fail literally → canonicalized pass | accepted-set drift, false-equal or false-unequal | `c3c4c6c9` + `akrogon run-check --name exporttool -- bun test ./.claude/skills/admin-emdash-fleet/test/export-tool.test.ts` | seconds | export-tool.py, fixtures |

No criterion needs new proof machinery: `bun test`, `akrogon run-check`, `bun:sqlite`, `python3` export-tool and the fleet runner all exist at AKROGON_BASE.

## Tests written this pass (red on base)

Planned: `backup-site.test.ts` (c1, c2, c5), `restore-drill.test.ts` (c3, c4, c6, c9), `export-tool.test.ts` (c9 sorted-equal canonicalization), `live-probe.ts` (c7, c8 — executed post-implement). Intentional reds recorded below after the run-check executions.

Committed as `7d9057abb` (tests only, before any product code). Red on the base:

- `check c1-backup: 1` — `implementation/check-c1-backup-1792257154051-931547.log`: 7 fails. New cases red as intended: by-name argv/appended SQL not produced (c1), `EXPORT_SCHEMA_CHANGED`/`EXPORT_UNSUPPORTED_OBJECT` never thrown (c2), `SUBFOLDER_LOCKFILE_MISSING` and subfolder manifest reads absent → `DEPLOYED_COMMIT_UNVERIFIED` (c5). The pre-existing "records the Build's commit" test also red because its assertions now expect the appended dump (updated, cited in the trailer).
- `check c3c4c6c9-drill: 1` — `implementation/check-c3c4c6c9-drill-1792257158349-932384.log`: 29 fails of 37. Every drill-path test reds at `RESTORE_COMPARE_FAILED` (seeded by-name backup vs whole re-export) — intended red covering the new c3/c4/c6/c9 cases; the existing tests regain green once the shared path lands.
- `check c9-exporttool: 1` — `implementation/check-c9-exporttool-1792257160076-932974.log`: 1 fail of 13, the canonicalization case (old `IF NOT EXISTS`/whitespace form compares unequal literally); the negative sibling passes already.
- `live-probe.ts` (c7/c8) committed unrun: it imports `exportD1ByName`, which U1 adds; A runs it once after the units land and writes `implementation/report.md`. Its "red" on base is the missing module.

No unexpected failure modes observed in the red run.

## Held limitations

- The by-name recording binds argv to the recorded 5-table shape; offline tests prove that world, N-table behavior is proven live (criterion 7).
- `search not checked` covers enabled collections whose dump lacks `_emdash_fields`/`ec_<slug>` tables or a published entry — recorded, never counted as passed.
- Schema-change detection compares discovery rows, not an mvcc snapshot; a change that lands between the two reads and restores the same row set is out of scope.

## Implementation notes

- 2026-10-17 check.repair, F1: brief criterion 4 requires the known entry and SQL-edited word to be searchable, so read `_emdash_fields.type`, select Portable Text's indexed text/alt/caption/code leaves, and edit the selected JSON leaf while preserving the document.
