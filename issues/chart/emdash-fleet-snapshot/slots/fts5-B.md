# Slot B: FTS5 export

2026-10-17. No Cloudflare calls or outside writes performed. Timings below are guesses for a small site, not measurements. No model-dollar cost is recorded.

## Options

| Option | What it does and cost | What it breaks or invites |
|---|---|---|
| **O1 — Export ordinary tables without changing the source; rebuild search on the restored site. Recommended.** | Discover tables, exclude EmDash FTS virtual/shadow tables and their synchronization triggers, export authoritative data and retain the other schema objects. Deterministic, no AI calls. Guess: 1–5 minutes for a small export, plus seconds to minutes for restore-side indexing. | Selected-table exports can omit indexes/triggers. Separate export requests can observe different database states. A page returning 200 does not prove reconstructed search works. Address these explicitly below. |
| **O2 — Drop source FTS tables, export, recreate and repopulate them. Reject.** | Uses whole-database export after destructive changes, then repairs production search. Deterministic, no AI calls. Guess: 1–5 minutes plus indexing and a maintenance window. | A backup job now changes production. Failure between drop and rebuild leaves search broken, concurrent requests can recreate FTS before export, and repeated backups repeat this exposure. Recreating empty tables alone loses indexed content. Requires write quiescence and recovery even when export fails. |
| **O3 — Retain FTS by serializing its virtual/shadow tables separately. Reject.** | Adds a custom SQLite/FTS dump and restore alongside ordinary export. Deterministic, no AI calls. Guess: several extra requests per searchable collection and seconds to minutes of extra work. | Couples backups to FTS storage internals and duplicates derived data. Ordinary row insertion into shadow tables is not a proven portable restore protocol. No inspected version-pinned tool contract establishes this path. |

**Evidence, checked 2026-10-17:** primary Cloudflare [import/export documentation](https://developers.cloudflare.com/d1/best-practices/import-export-data/) describes table selection, the virtual-table restriction, drop/recreate workaround, and export blocking other requests. Primary EmDash [backup documentation](https://docs.emdashcms.com/guides/backups/) recommends excluding search indexes, explicitly saving indexes/triggers omitted by table selection, and rebuilding through the search API. This is stronger than assuming whole-database and selected-table exports behave identically. Remote behavior at the deployed Wrangler pin still needs a probe.

## Recommendation and restore contract

Use O1 in both `backup-site.ts:148–152` and `run-restore-drill.ts:219–223`. Those currently run unconditional whole-database exports. Prefer one selected-table export job where the pinned tool supports repeated `--table`, rather than a separate job per table. Preserve ordinary table schema/data, explicit indexes, ordinary triggers and any application views. Exclude only the known regenerable FTS family and provider-managed objects. Do not exclude all `_emdash_*`: collection/search configuration is required to rebuild. Unknown virtual-table types need a named refusal or a separately proven strategy, not silent omission.

Capture schema objects separately if selection omits them. Restore tables and rows before ordinary triggers/indexes; omit FTS synchronization triggers until EmDash rebuilds them. They attach to content tables, so filtering only by a trigger's `tbl_name` misses them. Installed EmDash 1.0.1 source names them `_emdash_fts_<collection>_{insert,update,delete}` (`node_modules/emdash/src/search/fts-manager.ts:213,239,254`). Its `rebuildIndex` drops/recreates the index and triggers, then populates from content (`:295–310`), including Portable Text extraction (`:98–150`). Use that implementation, not a hand-written generic FTS rebuild.

Restore the matching deployed application version, then call its search API before declaring recovery ready. Installed 1.0.1 `src/astro/routes/api/search/index.ts:40–59` invokes `ensureSearchHealthy` and restricts anonymous searches to published content. `src/search/fts-manager.ts:602–617` repairs absent indexes only when search configuration remains enabled. `src/emdash-runtime.ts:3171–3197` swallows repair errors, so HTTP 200 alone is inadequate: assert a known published entry appears for its unique term in each searchable collection. Assert a known absent term returns no result. On the isolated drill, update a disposable entry and search the new term to prove synchronization triggers work, then remove it.

The current drill proves SQL statement equality, one page and one media object (`run-restore-drill.ts:219–223,254–265`), not search. Keep authoritative-data comparison separate from regenerated FTS objects. Its re-export must use the same exclusion/schema policy even after search has rebuilt. `export-tool.py:10–16,43–47` currently rejects unsupported statement categories such as CREATE VIEW, so discovering views must lead to explicit support or refusal before backup is marked restorable.

All repository/source evidence above is **primary code**, inspected 2026-10-17. Fleet script paths are under `.claude/skills/admin-emdash-fleet/scripts/`. EmDash version is from `node_modules/emdash/package.json:3`.

## Required probes before handoff

Not executed. Run only after an explicit grant on disposable resources in an identified test account. Use the consumer's installed `./node_modules/.bin/wrangler`, verify **4.143.1**, and retain command, revision, outputs and exit codes. Existing pin evidence: `admin-emdash-fleet/test/wrangler-pin.test.ts:16–24`. Names below designate disposable resources, never production.

```sh
./node_modules/.bin/wrangler --version
./node_modules/.bin/wrangler d1 create fleet-fts-probe
./node_modules/.bin/wrangler d1 execute fleet-fts-probe --remote --yes --command "CREATE TABLE probe_content(id INTEGER PRIMARY KEY, title TEXT); INSERT INTO probe_content VALUES(1,'fleetuniqueterm'); CREATE INDEX probe_title ON probe_content(title); CREATE TABLE probe_audit(id INTEGER); CREATE TRIGGER probe_insert AFTER INSERT ON probe_content BEGIN INSERT INTO probe_audit VALUES(new.id); END; CREATE VIRTUAL TABLE _emdash_fts_probe USING fts5(title); INSERT INTO _emdash_fts_probe(title) VALUES('fleetuniqueterm');"
./node_modules/.bin/wrangler d1 export fleet-fts-probe --remote --output=whole.sql
./node_modules/.bin/wrangler d1 export fleet-fts-probe --remote --table=probe_content --table=probe_audit --output=selected.sql
./node_modules/.bin/wrangler d1 execute fleet-fts-probe --remote --json --command "SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY type,name;"
./node_modules/.bin/wrangler d1 execute fleet-fts-probe --remote --json --command "SELECT rowid FROM _emdash_fts_probe WHERE _emdash_fts_probe MATCH 'fleetuniqueterm';"
```

This proves the expected whole-export failure, selected-export behavior with FTS present, index/trigger inclusion or omission, and that source search remains intact. Save the schema query before and after export to verify no source schema change. Extend the disposable fixture with foreign keys and a view to settle import order/schema preservation. Import the completed selected dump into a second disposable D1 using `wrangler d1 execute fleet-fts-restore --remote --file=complete.sql --yes`, then compare authoritative schema/data and exercise its ordinary trigger. `complete.sql` must be produced by the candidate export implementation, not a hand-patched success fixture.

Separately, use a real pinned EmDash search-enabled test consumer with known published content and media. After backup and isolated restore/deploy, request:

```sh
curl --fail-with-body --get "$FLEET_DRILL_URL/_emdash/api/search" --data-urlencode 'q=fleetuniqueterm' --data-urlencode 'collections=probe'
```

Bind `FLEET_DRILL_URL` to the disposable drill Worker and `probe` to the seeded searchable collection. Check returned entry identity, not just status. Exercise the update/new-term and absent-term cases there. The existing entrypoint is `bun .claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts --workspace website --run-id <recorded-run-id>`; it needs the new search checks to prove this property. Delete disposable D1 databases/Worker/bucket/KV and prove absence through read-back, as the current drill does at `run-restore-drill.ts:270–299`.

Record these real outside-tool responses keyed to Wrangler and EmDash versions for replay; re-record on pin changes. Do not replace the remote FTS failure with a fabricated fixture. Before creating drill resources, validate the available dump, schema policy, application revision and search expectations, per systemic-structure Taken 3a/4a.

## Material questions

- **Q1:** What consistent recovery point is promised while editors or jobs write during separate schema/data/media reads? A bookmark recorded before export does not bind later exports to that bookmark (`backup-site.ts:143–149`). Choose write quiescence or a proven consistent snapshot mechanism before calling this an atomic snapshot.
- **Q2:** Which deployed EmDash versions are supported for automatic search repair? The inspected 1.0.1 implementation is evidence for that version, not every historical backup's application.
- **Q3:** What proves search on a searchable collection with no published entries? Report it as empty/not exercised, or seed a disposable entry only on the restored drill. Never label an empty response alone as working-search proof.
