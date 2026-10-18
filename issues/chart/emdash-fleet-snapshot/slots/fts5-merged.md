# FTS5 export, merged (A, B, C)

Sources: fts5-B.md, fts5-C.md, A's research 2026-10-17 at d8815709c. Tags name the slots whose notes hold the line.

## Pick
- Back up without touching the live database: export every table by name except the search index, and let the restored site rebuild search (A,B,C).
- Drop-and-recreate on the live database is rejected. It makes a nightly backup change production, leaves search broken if it fails mid-way, and pins the fleet to EmDash's internal FTS schema (A,B,C).
- Backing up FTS shadow tables is rejected: derived, internal, version-coupled (B,C).

## Evidence
- EmDash backup guide, https://docs.emdashcms.com/guides/backups/ (no page date, checked 2026-10-17): plain `wrangler d1 export --remote` fails once search is enabled; "Export the other tables by name and leave the search index out; the restored site rebuilds it." Table list from `sqlite_master` excluding `_emdash_fts_*`, `sqlite_*`, `_cf_*`. Indexes and triggers read separately from `sqlite_master` excluding `_emdash_fts_*` names and tbl_names, loaded last. Search rebuilds on the first `/_emdash/api/search` call (A,B).
- Cloudflare D1 import/export, updated 2026-04-21, checked 2026-10-17: "Export is not supported for virtual tables, including databases with virtual tables." Workaround is drop, export, recreate. "A running export will block other database requests." (A,B,C)
- wrangler 4.143.1 `d1 export` declares `table` with `array: true` and sends `dump_options` in one POST to `/d1/database/<id>/export` (installed wrangler-dist/cli.js). One call can carry every table, so the export stays one server job, as today (A).
- EmDash `verifyAndRepairIndex` rebuilds when the FTS table is missing and `search_config` is enabled; `rebuildIndex` drops and recreates the table and its 3 triggers, then repopulates from content (emdash 1.3.0 src/search/fts-manager.ts:295-317, 601-617; 1.0.1 same shape per B) (A,B,C). It runs lazily via `ensureSearchHealthy` on the search API and swallows errors (emdash-runtime.ts:3288-3305), so HTTP 200 alone proves nothing (A,B).
- Fleet today: one whole export at backup-site.ts:149 and drill re-export at run-restore-drill.ts:220; the drill proves SQL equality, one page and one media object, never search (run-restore-drill.ts:217-265) (A,B,C). The drill re-exports before it deploys (:220 vs :247), so the drill database has no FTS table at re-export time (A).
- Prior capture: fleet-replay recorded F2 (`d1 export` refuses virtual tables) at wrangler 4.143.1 on tamdoma-primary, limit "the FTS5 export sequence is not recorded" (issues/closed/shared-contracts/fleet-replay/readiness.yaml) (A).

## Shape for the leaf
1. Backup reads the table list and the index/trigger SQL from `sqlite_master`, then runs one `d1 export --table ...` for all listed tables. Backup and drill re-export use the same path (A,B,C).
2. Exclusion follows EmDash's guide: `_emdash_fts_*` (tables, shadow tables and the 3 sync triggers, which are named `_emdash_fts_<slug>_{insert,update,delete}`), `sqlite_*`, `_cf_*`. `_emdash_collections` and every other `_emdash_*` table stay, because rebuild needs `search_config` (A,B).
3. Any other virtual table halts with a named error instead of being dropped silently (B; A agrees).
4. The dump never holds an `_emdash_fts_` object. A deterministic export-tool check enforces it, so no stale FTS trigger can break writes on the restored database (A; answers C P-B).
5. The drill, after deploy, calls `/_emdash/api/search?q=<term>` for a known published entry in each searchable collection and requires that entry in the results (A,B,C). A term known absent returns nothing (B).
6. Consistency: one export call for all tables keeps today's single-job snapshot. Index and trigger SQL change only on deploy or migration (A; answers B Q1 and C P-C).

## Points where slots differ
- Write-after-restore check (B,C): the drill edits an entry after restore and searches the new text. A: the drill has no admin session (run-restore-drill.ts sets only a KV session namespace, :149), so this needs new auth machinery. EmDash's `rebuildIndex` recreates the triggers, so the check tests EmDash, not the backup. A proposes item 4 instead.
- HTTP query-API dump fallback (C): A keeps it out of the leaf. If the probe shows by-name export refused, this fork reopens.
- Searchable collection with no published entries (B Q3): A proposes the drill reports it "search not exercised" in its evidence and still passes, with the empty case named in the report.
- Views (B): export-tool.py rejects CREATE VIEW today. A keeps that refusal and adds no view support.

## Probe before handoff (A,B,C)
On tamdoma-primary at wrangler 4.143.1, two throwaway D1 databases named `probe-<date>-fts-*`, synthetic data only:
1. Create the source database with a content table, a row, an index, an ordinary trigger, `_emdash_collections`-like config row and an FTS5 table named `_emdash_fts_probe` with a row.
2. Whole export: expect the virtual-table refusal.
3. One `d1 export --table a --table b ...` of the non-FTS tables: expect SQL, exit 0. Check whether indexes and triggers ride along.
4. Read `sqlite_master` before and after: no change. FTS MATCH still returns the row.
5. Load the by-name dump plus index/trigger SQL into the second database through the drill's `d1 execute --file` path. Compare with `export-tool.py sorted-equal`.
6. Delete both databases and read back their absence.
Limits: does not prove EmDash rebuild on a deployed site. The leaf's live drill proves that.

## Rebuttals resolved (A accepts all)
- B F1: backup reads `sqlite_master` before and after the export and halts with a named error if it changed. One export call plus this check gives a coherent dump without touching production (A,B).
- B F2: discovery also queries views and halts before upload when any view exists. No view support is added (A,B).
- B F3, C F1: the drill proves the restored site keeps search in sync. After its first search call, it updates one known published entry's searchable text with `d1 execute --remote` on the drill database (existing machinery, run-restore-drill.ts:217), then searches the new term and requires that entry. No admin session is needed (A,B,C). This replaces A's "Points where slots differ" line 1.
- C F2 discusses another chart's merge and states no disagreement here. Not used.
