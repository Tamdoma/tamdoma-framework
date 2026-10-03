# Brief U6r: compare-clean remainder (emdash-conversion)

## 1. Goal

Finish the crawl-compare contract on top of the U10 shared-component fixture: correct exit semantics, read-only crawl (no dev-bypass), exact dist-static file form, zero-issue happy path on both fixtures, and the first real offer-path run. Original brief-6 C1-C6 plus the corrections below.

## 2. Numbered acceptance criteria

1. `crawl-compare.ts` writes `dist-emdash/` + `.compare-report.json`, then exits 1 with `TEXT_NOT_ON_STATIC` (naming first route+aspect) when any such issue exists, else exits 1 with `COMPARE_MISMATCH` (naming first route+aspect) when any mismatch issue exists, else exits 0. Existing tests asserting exit-0-with-issues are updated.
2. No `dev-bypass` (or any setup-mutating) call during crawl. Redirect sources come from `<project>/src/emdash/redirect-sources.json` (`{version: 1, sources: [{source, disposition, target?, via}]}` where `via` is `seed|worker|skipped`), written by `build-seed`.
3. Output file names match `dist-static` exactly (file form: `about.html`, `locations/north-town.html`), derived per route from the static tree (route `/about` → `about.html`; nested → `<path>.html`); directory-form writes are gone.
4. Happy path on the main fixture (real chain on scratch copy): `crawl-compare` exits 0 with zero issues. `lib/normalize.ts` may gain ONLY dev-only nodes actually observed in the live render, each documented in code and each with a must-not-hide unit case (same rule as U2). No other normalizer widening.
5. Real chain with `--offer-slug spring-sale` on the landing fixture: `fill-local` exits 0, `entry-ids.json` `offers` holds `spring_sale`, `page-entry-map.json` holds the offer route, `crawl-compare` exits 0 with zero issues.
6. All existing tests stay green (updated where they asserted old semantics). `bun test` on owned/touched paths plus the section 7 command pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/brief-6.md` (original criteria), `u6-report.md`, `u10-report.md` (registry mapping, redirect-sources shape, fixture notes)
- U6's `crawl-compare.ts` (dev-bypass call, file naming, exit path), U2's `lib/normalize.ts` (extend minimally)
- U10's real `dist/` output form

## 4. Change list and needed interfaces

Owned paths: `scripts/crawl-compare.ts`, `scripts/lib/normalize.ts` (dev-nodes only), `test/crawl-compare.test.ts`, `test/unit/normalize.test.ts` (new-rule cases), `test/negative/` dirs for C5 codes (updates only).
Landed prerequisites: U1-U8, U10. Consumed output: U10 redirect-sources + dist form.
Explicitly NOT owned: `fill-local.ts` (works), `build-seed.ts`, fixture files, `e2e.spec.ts`.

## 5. Do-not, reasons and exceptions

- Do not widen the normalizer beyond observed dev-only nodes; extra rules hide real diffs. Exception: none.
- Do not call dev-bypass or any mutating API in crawl (no PUT/POST, no deletes); it is read-only. Exception: none.
- Do not weaken the four `COMPARE_MISMATCH` negatives or the `TEXT_NOT_ON_STATIC` negative. Exception: none.
- Do not edit the fixture in place in tests; scratch copies only. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: narrow normalizer, read-only crawl, honest negatives, scratch only; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read brief-6, U6/U10 reports, current crawl + normalizer (all criteria).
2. Exit semantics + redirect-sources input + file-form names; update affected tests first (C1-C3).
3. Iterate the happy path to zero issues, adding only observed dev-only nodes with must-not-hide cases (C4).
4. Landing offer run per C5.
5. Owned tests + full skill dir `bun test` + section 7 (C6).
Advisory size: about 6 files, under 30 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted `bun test` results (wall time), both real-chain results, and the section 7 command. Commit only owned paths; return the commit ID. `--resolve` against a real TLS origin stays a recorded limitation (L8 covers it).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
