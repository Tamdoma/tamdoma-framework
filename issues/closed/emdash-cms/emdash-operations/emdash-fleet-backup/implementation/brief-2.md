# Brief U2: export tool and recorded fixture

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u2 (detached, at leaf HEAD ac98d5c13). Skill root: `.claude/skills/admin-emdash-fleet/` (new in that worktree).
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Write `scripts/export-tool.py` and its test with a real recorded D1 export. Plan decisions D10, IN6. Wave 1, no prerequisite. Owns exactly: `scripts/export-tool.py`, `test/export-tool.test.ts`, `test/fixtures/export-raw.sql`, `test/fixtures/README.md`. Shared test resource: a local EmDash project you build under `$TMPDIR` for the one-time capture.

## 2. Acceptance criteria
1. `export-tool.py reorder <raw> <out>` on the recorded export (which has a `media` row before `media_folders` exists, i.e. D1's table-dump order) writes one file ordered: PRAGMA statements, all `CREATE TABLE`, all `INSERT`, then `CREATE INDEX` and `CREATE TRIGGER`. Every trigger body stays whole, including one containing `;` (use `sqlite3.complete_statement` for splitting, in one shared function `split_statements`). A statement fitting no bucket exits non-zero naming its first 40 characters.
2. `export-tool.py check <sql>` loads the file into `:memory:` sqlite3 and runs `PRAGMA foreign_key_check` and `PRAGMA integrity_check`. Exit 0 on the reordered file. The raw file fails to load or fails the check (prove this in the test: it is the real FK-order failure case).
3. `export-tool.py sorted-equal <a> <b>` exits 0 only when sorted statement lists (via the same `split_statements`) match, prints counts only, never statement text. Exits non-zero for an export with one changed row and for one with a missing statement.
4. `export-tool.py media-keys <sql>` prints JSON `[{storage_key, content_hash}]` from the `media` table; a row with null `content_hash` prints `content_hash: null`.
5. `test/fixtures/README.md` records the exact capture command and the capture date.

## 3. Read-first list
- `.claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` (stdlib Python script pattern, argparse style)
- `.claude/skills/dev-build-astro/test/emdash-kit/` and `.claude/skills/dev-build-emdash/test/` (how a local EmDash project and seed are built and run; find how `fill-local.ts` creates a local site with a media item)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md` (D10, IN6) and `design.md` (export-tool.py section, standing design chain-trigger rule)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- `scripts/export-tool.py`: Python 3 stdlib only (`sqlite3`, `json`, `sys`, `argparse`). Subcommands `media-keys`, `reorder`, `check`, `sorted-equal` as above. One `split_statements(text) -> list[str]` using `sqlite3.complete_statement`. Statement classification by leading keyword after stripping comments and whitespace: `PRAGMA`, `CREATE TABLE` (also `CREATE VIRTUAL TABLE`), `INSERT`, `CREATE INDEX`/`CREATE UNIQUE INDEX`, `CREATE TRIGGER`; `BEGIN TRANSACTION`/`COMMIT` lines from D1 export are dropped in `reorder` only if the raw export carries them (check what the recorded file really holds, keep one transaction-free file D1 `execute --file` accepts; record your decision in the README). Stable order inside each bucket (input order).
- `test/export-tool.test.ts` (bun:test): spawns `python3 <skill>/scripts/export-tool.py` with `Bun.spawn`, using the recorded fixture and derived variants written to a temp dir (changed row, removed statement, trigger with `;` body appended to a copy if the recorded export lacks one: but then say so in the README, because the recorded file itself must stay unpatched).
- `test/fixtures/export-raw.sql`: the REAL output of `wrangler d1 export <db> --local --output <file>` from a local EmDash project whose seed holds one media item inside a media folder. Record it, never hand-patch it. If wrangler is not installed, install it in the worktree through the EmDash kit project's own dependencies (not the repo root `package.json`). Do not log the export output beyond the file (local export prints no presigned URL, but keep to the file).

## 5. Do-not, reasons, exceptions
- Do not edit outside owned paths (parallel unit U1 owns other paths). Exception: none.
- Do not stage `.claude/settings.json`. Stage explicit paths only.
- Do not hand-edit `export-raw.sql`: the test proves the real FK-order failure, a patched file proves nothing. Exception: none; re-record instead.
- Do not add dependencies or touch root `package.json` (unit U9 owns it).
- Do not write a second splitter anywhere (writer and checker share one rule).
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A.
- If a local EmDash capture is impossible (no project can be built offline), return a mismatch with the blocking evidence. Do not fabricate a fixture.
Restated: owned paths only, settings.json untouched, fixture recorded not patched (patched proves nothing), no new deps, one splitter (loader and comparer must split alike), mismatch over invention.

## 6. Ordered steps (about 4 files, under 30 turns)
1. `bun install --frozen-lockfile`. Build the local EmDash project and capture `export-raw.sql`; write the README with command and date. Confirm a `media` INSERT precedes the `media_folders` CREATE in the raw file (if D1 export orders differently than the design says, return a mismatch with the evidence).
2. Write `test/export-tool.test.ts` for criteria 1 to 4, confirm red (script absent).
3. Write `export-tool.py` until green.
4. Commit only owned paths: `emdash-fleet-backup U2: export tool and recorded fixture`.

## 7. Commands
- `bun test .claude/skills/admin-emdash-fleet/test/export-tool.test.ts`
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report
Criteria 1 to 5 pass with pasted output and a link from each to its test. Include the capture command and wrangler version in the report.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.
