# Test fixtures

## export-raw.sql

Real D1 export, recorded 2026-10-02 with wrangler 4.143.1. Never edit it by hand. Re-record instead.

Source project: a copy of `.claude/skills/dev-build-astro/test/emdash-kit/site` (emdash 1.0.1), run with `astro dev` against a local wrangler config (D1 database `emdash-src`). The dev-bypass setup created the admin and seeded `dice.png` (null `content_hash`). Then one media folder `Brand` was created and `logo.png` uploaded into it through `POST /_emdash/api/media/folders` and `POST /_emdash/api/media` (`folderId` set).

Capture command, run in the project root with the dev server stopped:

```
wrangler d1 export emdash-src --local --config wrangler.capture.jsonc --output export-raw.sql
```

`wrangler.capture.jsonc` is the dev server's `.emdash/wrangler.local.jsonc` copied to the project root with `main` set to `./src/worker.ts`. The config must sit in the root because `wrangler d1 export --local` reads D1 state from `.wrangler/state` next to the config file.

What the recording holds:

- Order is D1's table-dump order: the `media` INSERT (line 101) comes before `CREATE TABLE IF NOT EXISTS "media_folders"` (line 233). `media.folder_id` references `media_folders`, so loading the raw file with foreign keys on fails with `no such table: main.media_folders`.
- Line 1 is `PRAGMA defer_foreign_keys=TRUE;`.
- 29 `CREATE TRIGGER` statements, multi-line, with `;` inside the bodies. The recorded file already covers the trigger case, so the tests patch nothing in.
- No `BEGIN TRANSACTION` or `COMMIT`. `reorder` therefore does not handle them. One would fail as a statement fitting no bucket. The reordered file stays transaction-free, which is what `wrangler d1 execute --file` takes.
- Statements are `PRAGMA`, `CREATE TABLE IF NOT EXISTS`, `INSERT INTO`, `CREATE [UNIQUE] INDEX` and `CREATE TRIGGER` only.
- Local dev-bypass data only (admin user, hashed dev API token). No real credentials.

`export-tool.py check` loads inside one transaction with `foreign_keys=ON`, like a D1 batch, so `defer_foreign_keys` defers until the end and the reordered file passes.
