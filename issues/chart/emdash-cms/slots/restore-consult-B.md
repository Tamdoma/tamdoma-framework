# Consult: D1 restore of an EmDash export fails as one file

You are slot B, consulting for the EmDash chart (`issues/chart/emdash-cms/`). Research only. Don't run wrangler, don't call Cloudflare, and don't read `.env*`.

## Observed (wrangler 4.143.1, 2026-09-29)
- `wrangler d1 export <db> --remote --output f.sql` on a live EmDash 1.0.1 database gives `slots/restore-dump.sql` (133 KB, starts with `PRAGMA defer_foreign_keys=TRUE;`, 71 tables, 238 INSERTs, 170 indexes, 15 unique indexes, 23 triggers, some triggers with nested BEGIN/END).
- `sqlite3 -bail :memory: < restore-dump.sql`: no errors.
- `wrangler d1 execute <fresh db> --remote --file restore-dump.sql --yes`: `✘ [ERROR] {"D1_RESET_DO":true}`, twice. The log has nothing more.
- A `sqlite3 .dump` re-export split as (a) CREATE TABLE plus INSERT together: same error. (b) Only CREATE TABLE: ok. (c) INSERTs one file per table, each prefixed with `PRAGMA defer_foreign_keys=TRUE;`: all ok. (d) Indexes plus triggers: ok. Afterwards, table, index and trigger counts and row counts match the source.

## Questions
1. What does `D1_RESET_DO` mean, and what known cause fits (a) failing while (b) and (c) pass? Cite sources (Cloudflare docs, workers-sdk issues, Discord or community threads), with URL and date read.
2. What's the simplest restore procedure a backup leaf can rely on: Time Travel restore, a split import, a newer or older wrangler, or something else? Name what each choice doesn't prove.
3. Anything in `restore-dump.sql` that looks like the trigger, such as a specific statement or table?

Write the answer to `slots/restore-consult-B-answer.md`, under 40 lines, with sources. Then print `restoreconsultfinished`.
