# Brief U8r: full-Croatian admin remainder (emdash-conversion)

## 1. Goal

Close U8's F1 qualification so brief C7 holds fully: collection labels in the sidebar, block labels in the picker, and a select field's label/dropdown/selected value in Croatian, with list rows loading. (EmDash's own chrome strings stay English: out of scope per design 2a, which forecloses forced locale.)

## 2. Numbered acceptance criteria

1. Kit `labels/hr.json` gains the missing keys with Croatian values: `pages`, `locations`, `site`, `kind`, `page`, `location`, `site_name`, `header`, `footer`, `logo` (verify each against actual lookup keys in `mapSectionsToSchema`/`build-seed`; add only keys that are looked up). `labels/en.json` gains the same keys in English (keep catalogs symmetric; check for a kit key-parity test first).
2. `build-seed` routes its hardcoded English labels through the catalog: the `site` collection label/singular and site field labels, the `kind` field label. No other `build-seed` behavior or CLI change.
3. The `kind` select options become Croatian values (no logic consumes kind values outside seed data; verify by grep before renaming). Fixture page-data `kind` values change to match; if any static template branches on kind, update it consistently. Static render and seed stay consistent so the compare stays clean.
4. `test/e2e.spec.ts` asserts full Croatian: sidebar collection labels, block picker labels, select dropdown options + selected value, field labels, list rows loaded (no "not found"). List-view EmDash chrome may stay English (recorded, not asserted).
5. Affected unit tests updated (`build-seed` label/option assertions, label-catalog tests if any). `bun run test:e2e:emdash-conversion` passes (3 tests) with trace paths recorded; `bun test` on owned/touched paths plus the section 7 command pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/u8-report.md` (F1 detail, O3 context), `u4-report.md` (seed behavior)
- `scripts/lib/labels.ts` + `block-mapping.ts` label lookup (exact keys used)
- `scripts/build-seed.ts` hardcoded labels (site block ~line 553, kind field ~line 535, `kindOptions` ~line 525)
- Kit `labels/hr.json` + `en.json` and any kit catalog test

## 4. Change list and needed interfaces

Owned paths: `dev-build-astro/kit/emdash/labels/hr.json`, `labels/en.json`, `dev-build-emdash/scripts/build-seed.ts` (labels only), `test/e2e.spec.ts`, `test/fixture/**/kind` data values (+ templates only if kind-branching), affected label/option unit-test assertions.
Landed prerequisites: U1-U8, U10. Consumed output: U8 e2e + O3 fix.
Explicitly NOT owned: normalizer, crawl/fill scripts, any other kit file, any other fixture structure.

## 5. Do-not, reasons and exceptions

- Do not touch the O3 middleware fix or any other kit file; catalogs only. Exception: none.
- Do not change seed shapes, slugs, or CLIs; labels/values only. Exception: none.
- Do not Croatianize EmDash's own chrome; it is en-only upstream. Exception: none.
- Do not edit the fixture in place in tests; scratch copies only. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: catalogs plus label routing plus kind values plus e2e assertions; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; audit every label lookup key and hardcoded label; check kit catalog parity tests (all criteria).
2. Catalog keys + build-seed label routing + kind values (C1-C3), updating unit assertions as behavior intentionally changes.
3. e2e assertions to full Croatian; run the suite (C4, C5).
4. Owned tests + section 7 (C5).
Advisory size: about 8 files, under 25 turns. e2e takes minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted `bun test` results, Playwright results with trace paths, and the section 7 command. Commit only owned paths; return the commit ID (no traces committed).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
