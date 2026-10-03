# U6 worker return (landed as lane commit 57382d8 + follow-ups)

Commit: 57382d8e53f43d81337c87bee2e599b36bcc8f79

## For U7/U8 (export/import, e2e)

- Chain on scratch: `copyFixture` → real `write-profile` → real `build-seed` → real `fill-local` (localId `emdash-src`) → filled site + `src/emdash/entry-ids.json` + `page-entry-map.json`.
- fill-local nulls block image URL strings in its memory-patched `.emdash/seed.json` before dev-bypass (live seed apply validates and rejects strings; design probe assumed no validation), then PUT-restores real media `{id}` values from the patch record. Sound; the file is deleted afterwards.
- `site` entry id is `site:main`, fetched unencoded (`site%3Amin` 404s).
- Token never printed/written (asserted); deployed wrangler hash asserted byte-identical.
- Committed files fill-local writes (D8 feed): `src/emdash/entry-ids.json` only (plus gitignored `.emdash/wrangler.local.jsonc`, deleted seed).

## For U10/U6r (rework)

- crawl-compare currently always exits 0 and records issues; brief-6r changes this to exit 1 with `COMPARE_MISMATCH`/`TEXT_NOT_ON_STATIC`.
- crawl-compare currently calls dev-bypass mid-crawl for the redirects API; brief-6r replaces this with `src/emdash/redirect-sources.json` (written by U10's build-seed).
- crawl-compare currently writes directory-form HTML (`about/index.html`); brief-6r requires exact dist-static file form.
- Happy-path fixture currently yields 90 issues (frozen stub dist); U10 + U6r make it clean.
- Offer path (`offers` non-empty) coded but never run; U6r runs it on the landing fixture.

## Evidence

- Skill test dir: 116 pass, 0 fail, 19 files. Section 7 green. Real-run logs in U6 worktree `.u6-evidence/` (removed with worktree).
