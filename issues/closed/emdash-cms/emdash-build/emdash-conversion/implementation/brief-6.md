# Brief U6: fill-local and crawl-compare (emdash-conversion)

## 1. Goal

Implement `scripts/fill-local.ts` (brief C4), `scripts/crawl-compare.ts` (brief C5), and `scripts/verify-emdash-compare.ts` (plan IN1), each proven by one real local run on the converted fixture. Plan decisions: D1, D8, D9.

## 2. Numbered acceptance criteria

1. `fill-local.ts --project <path>` on a scratch copy converted by the real `write-profile` + `build-seed`: starts `astro dev` via `startLocalEmDash({projectPath, port, localId: "emdash-src"})` on a free port, fills through `GET /_emdash/api/setup/dev-bypass?token=1` keeping the token in memory (test asserts stdout and all written files lack the token value), deletes `.emdash/seed.json` afterwards, uploads every planned image via `POST /_emdash/api/media` + `PUT /_emdash/api/media/{id}` alt with `contentHash` equal to the source sha1, round-trips every entry with `PUT` (`{data, _rev}`, `X-EmDash-Request: 1`) then `POST .../publish {_rev}`, requires every seed collection slug in `GET /_emdash/api/manifest`, maps entries to new IDs by slug (`site` keeps its id), and writes `src/emdash/entry-ids.json` (`home`, `site`, `offers` keyed by collection slug) and `page-entry-map.json` (`[{route, data_file, collection, entry_id, blocks:[{key, section_id}]}]`). The deployed config is byte-unchanged (hash before/after).
2. A negative fixture whose manifest lacks a collection fails `MANIFEST_COLLECTION_MISSING`.
3. `crawl-compare.ts --project <path> [--base-url <url>] [--resolve <host:443:ip>]` writes `dist-emdash/` with every `.page-map.json` route, `sitemap.xml`, `robots.txt`, `/sitemap-<collection>.xml` for every seed collection including empty ones, every approved redirect source (no follow, status + `Location` recorded), one unknown URL as `404.html`, plus `.crawl-manifest.json` and `.build-origin.json`; exits 0 with `.compare-report.json` holding every equality aspect. Capture/compare run only through `capturePage`/`comparePages` from `lib/compare.ts`.
4. Negative fixtures fail `COMPARE_MISMATCH` naming route and aspect (changed heading, dropped script, changed image digest, missing alt) and `TEXT_NOT_ON_STATIC` for prose only on the EmDash page.
5. `verify-emdash-compare.ts` reads `dist-emdash/.compare-report.json`, exits 0 when clean and non-zero naming route/aspect otherwise.
6. A page-entry-map shape test asserts the exact C1 record shape on the real run output.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Landed U2 `lib/compare.ts`, U3 fixture + helpers + report, U4 scripts + report
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (full file; `startLocalEmDash` contract)
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (dev-bypass, token handling, entry-ID recording, media upload patterns to copy)
- Design probe rules: seed apply skips validation (PUT round trip required), `$media` reads nothing local (REST upload required), `.emdash/seed.json` precedence, slug ULID remap

## 4. Change list and needed interfaces

Owned paths: `scripts/fill-local.ts`, `scripts/crawl-compare.ts`, `scripts/verify-emdash-compare.ts`, `test/fill-local.test.ts`, `test/crawl-compare.test.ts`, `test/page-entry-map.test.ts`, `test/negative/` dirs for C4/C5 codes only.
Landed prerequisites: U2, U3, U4. Consumed output: U4 script CLIs; U3 fixture paths.
Binding facts: local ID `emdash-src`; dev-bypass URL `/_emdash/api/setup/dev-bypass?token=1`; media `contentHash` is `sha1:<hex>` of source bytes; publish evidence uses `updated_at`/revision, never `published_at`; file names match `dist-static/` (`build.format: 'file'`, `trailingSlash: 'never'`).

## 5. Do-not, reasons and exceptions

- Do not stub EmDash auth, REST, or the dev server; probes prove docs lie and only real runs catch it. Exception: none.
- Do not print or write the dev token; it is a live admin credential. Exception: none.
- Do not copy the fixture `node_modules` or symlink it; run in the project itself (probe S6 symlink failure). Exception: none.
- Do not store media file URLs in any project file; import changes `storageKey`, reference by ID only. Exception: none.
- Do not edit the fixture in place; scratch copies only. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: real server only, token stays in memory, no node_modules copies, IDs not URLs, scratch only; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read U2/U4/U3 reports, local-dev.ts, kit e2e patterns (all criteria).
2. fill-local test first (real chain write-profile, build-seed, fill-local on scratch copy + manifest negative + token-absence + deployed-hash assertions); implement (C1, C2).
3. crawl-compare test first (real crawl + 5 negatives); implement through `lib/compare.ts` only (C3, C4).
4. `verify-emdash-compare.ts` + test; page-entry-map shape test on the real output (C5, C6).
5. Run `bun test` on owned paths plus the section 7 command.
Advisory size: about 10 files plus negatives, under 40 turns. Local runs take minutes; record wall time per command.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted `bun test` results (with wall time for minute-long runs) and the section 7 command. Commit only owned paths; return the commit ID. Report the committed files each script writes (feeds `written_paths`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
