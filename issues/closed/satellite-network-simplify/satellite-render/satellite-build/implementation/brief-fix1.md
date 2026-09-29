# Brief-fix1: repair review findings (A-F1..F4, B-F1, B-N1, A-N2)

## 1. Goal

Repair all blocking review findings without weakening any criterion or test. Round 1 of 3. Plan D7/D8/D15/D16 + repair notes (2026-09-27) in plan.md; design "Variant assignment", "Version pin", "Frozen renderer versions", "#59".

## 2. Numbered acceptance criteria

1. (A-F1) `assertNoRawHtml` takes the page identity and every `RAW_HTML_IN_PAGE` halt names the page `url_path`. Inline code spans are stripped before scanning (fences already are), so `` `<div>` `` in a code span does not halt. Tests: halt message contains the url_path; code-span markup passes; real raw tag still halts.
2. (A-F2) variant-assignment module is design-verbatim: file `{_schema_version:'1.0.0', site_id, renderer_version, source: 'seed'|'fixture'|'review', slots}`; exported `variantAssignmentPath(siteRoot)`, `parseVariantAssignment(siteRoot)` (reads the file, validates `site_id` and every slot against frozen `renderers/<file.renderer_version>/modules.json`), `seededAssignment(siteId, seed, rendererVersion)` (reads that version's frozen table), `VARIANT_SLOTS`, `VARIANT_MODULES` (current version's table). `source:'review'` parses. Unknown slot/module halts `VARIANT_ASSIGNMENT_INVALID`. All readers/writers updated (resolve, render-sites, bundle entry, fixtures, tests, expectations scenarios). Seeded picks for 1.0.0 byte-identical: `test:renderer-expectations` reproduces without re-record.
3. (A-F3) Upgrade of a rendered site migrates the assignment: slots validated against the target frozen table; success rewrites the file with `renderer_version`=target (source preserved); removed module halts typed, naming site/slot/module. Target≠file version without an upgrade halts. Tests in a temp skill-copy with two versions: upgrade render green; removed-module halt. No new frozen version committed.
4. (A-F4) `repairLegacyCarrierClasses` has a production call site in the dev-anonymize-dom pipeline where semantic classes are preserved (near hash-css-classes.ts:310 per finding); a shipped legacy dist carries only base/card/elevated surface classes. C21 test reworked to run the real pipeline (no manual injection) and green. If no single correct stage exists, return mismatch with evidence instead of scattering call sites.
5. (B-F1) `"bun"` removed from the record-expectations import allowlist; `test:renderer-expectations` green.
6. (B-N1, A-N2) Audit `MISSING_INPUTS renderer build record` fixture stages `{status:'already_anonymized'}`; all audit subroutine docs claiming the summary as required input now name per-contract inputs (renderer: build-record; legacy: summary) — grep the whole subroutines dir, fix every stale claim.
7. Full affected suites green: render-satellite, renderer-expectations, renderer-colour, audit-satellite-network, legacy-scoped-style, token-contrast, deploy tests, plus section 7 command.

## 3. Read-first list

- plan.md repair notes (2026-09-27), design "Variant assignment" + "Version pin" + "Frozen renderer versions" (verbatim APIs)
- `scripts/variant-assignment.ts`, `scripts/render-sites.ts` (versionDirFor, resolve, runFrozenBundle), `scripts/render-page.ts` (assertNoRawHtml), `test/record-expectations.ts` (:176-182), `test/render-fixture-run.ts`
- dev-anonymize-dom pipeline (`run-pipeline.ts`, `hash-css-classes.ts` ~:310), `contrast-core.ts` repair fn, C21 test (~run-fixtures.ts:1730-1750)
- review-A.md F1-F4 + review-B.md F1 (in the leaf folder) for exact defect descriptions
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- render-page.ts: page-aware halts + code-span stripping. Callers pass `url_path`.
- variant-assignment.ts: rewrite to verbatim API; skill-dir resolution must work in source and in the frozen bundle (import.meta.url-relative; bundle cwd convention is repo root).
- render-sites.ts + site-dist.ts + render-bundle-entry.ts: new signatures; upgrade-migration step after intent write, before target render.
- `renderers/1.0.0/`: B-authorized one-time regenerate in place (delete dir, re-run freeze; 1.0.0 is unreleased, exists only in this leaf). Dist bytes must be unchanged: pre-freeze record one fixture dist hash, post-freeze compare equal, then expectations verify. Freeze-script overwrite guard stays as-is.
- dev-anonymize-dom: single repair call site; C21 test via real pipeline.
- record-expectations.ts: one-line removal. run-fixtures.ts: stage summary. Audit subroutine docs: per-contract inputs.

## 5. Do-not, reasons and exceptions

- Do not weaken any criterion, test, or halt: repair code to the design, not the reverse. Exception: none.
- Do not change the seeded-pick digest scheme or module tables: 1.0.0 dist bytes must be identical (criterion 2 proof). Exception: none.
- Do not commit a new frozen version or re-record expectations: the temp-copy two-version test is fixture-only. Exception: none.
- Do not touch A-N1/N3/N5 (accepted as-is) or audit/deploy branches beyond criterion 6. Exception: mismatch return with evidence.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: no weakened tests; identical 1.0.0 bytes; no new versions; accepted nits untouched; mismatch over silent scope change.

## 6. Ordered steps

1. A-F1 (criterion 1): page-aware halts + code spans; tests red/green.
2. A-F2 (criterion 2): verbatim module + all call sites; review-source + unknown-id tests red/green; regenerate 1.0.0 bundle; dist-hash equality proof; expectations green unre-recorded.
3. A-F3 (criterion 3): upgrade migration + halts; two-version temp-copy tests red/green.
4. A-F4 (criterion 4): pipeline call site + real-pipeline C21 test red/green (drop manual injection).
5. B-F1 + N1 + A-N2 (criteria 5, 6): allowlist removal, fixture staging, doc sweep with grep evidence.
6. Affected suites + section 7 (criterion 7); repair within this brief only.

Advisory size: about 12 files and under 48 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted test output, the 1.0.0 dist-hash equality proof, doc-sweep grep, and section 7 green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
