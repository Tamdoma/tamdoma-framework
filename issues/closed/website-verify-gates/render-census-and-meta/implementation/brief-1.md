# Brief 1: render-paragraph-coverage library + census subroutine

## 1. Goal

Plan D1-D6, D11: a shared library `_shared/libraries/render-paragraph-coverage/` that censuses every `blocks[].content` paragraph (plus SECONDARY `data.content`) in per-page `src/data/**/*.json` files against that page's built HTML, reporting per-route missing counts; `render-coverage.md` invokes it.

## 2. Acceptance criteria

1. `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff>` exits 0 when every extracted paragraph appears in its route's HTML, 1 when any route misses paragraphs, 2 on halt (`MISSING_INPUT`, `MISSING_DIST`, `PAIRING_UNMATCHED_FILE`, `PAIRING_AMBIGUOUS_ROUTE`, `MANIFEST_SHAPE_MISMATCH`).
2. Report written to `<log_path>.render-coverage.json` via `report-emitter`'s `writeJsonReport` (never to `log_path`); shape: `{status, checked_routes, failed_routes, skipped_files, skipped, reports: [{route, data_file, status, missing_count, paragraphs}]}`.
3. CUSTOM pairing: `composition_maps_path/custom/<slug>.json` `page` field → route; data file `src/data/pages/<slug>.json` (`homepage`→`home.json` alias). TEMPLATE: `templates/<type>.json` `pages[]` slugs pair `src/data/<family>/<slug>.json` to the dist route whose final path segment equals the slug; 0 matches → `PAIRING_UNMATCHED_FILE`, >1 → `PAIRING_AMBIGUOUS_ROUTE`. No composition maps → final-segment match for every data file, same halts. `src/data/shared/*`, `_*.ts`, `.ts` data modules → `skipped_files` with reason.
4. Fixture pair proves criterion 4 of the leaf: `fail-dropped-paragraph-nonfirst-route` (2 routes, paragraph absent from route 2's HTML → exit 1, report shows that route `missing_count: 1`) and `pass-restored` (exit 0).
5. `render-coverage.md` rewritten: run the runner, PASS only when exit 0, FAIL cites `RENDER_PARAGRAPH_MISSING:<route>:<count>` per failing route, HALT propagates exit-2 codes; `coverage_basis: scope=census; surface=every built HTML route; renditions=extracted data paragraphs plus built HTML`.
6. `package.json` gains `validators:verify-render-coverage-fixtures` and it is appended to `framework:verify:core` next to the mockup-coverage entry.

## 3. Read-first list

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{writer-extractor,matcher,normalizer,mockup-extractor,types}.ts` — reuse `extractWriterParagraphs` line-loop (extract into an exported helper it wraps), `normalizeText`, `MIN_PROSE_CHARS`, `matchParagraph`, `paragraphReport`, `extractMockupCorpus`, `CoverageHalt` pattern, `ParagraphReport`/`WriterParagraph` types
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/{handoff,html-files}.ts` — copy the handoff-resolution and route-enumeration pattern
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/{run-coverage,verify-fixtures}.ts`, `INDEX.md`, `kit/fixtures/` — runner/report/fixture shape to mirror
- `.claude/skills/_shared/libraries/report-emitter/index.ts` — `writeJsonReport`
- `.claude/skills/_shared/libraries/repo-paths/` — `resolveRepoPathField`
- `.claude/skills/test-verify/subroutines/verify/{render-coverage,mockup-content-coverage}.md` — subroutine style
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` lines ~110-130 — `homepage`→`home.json` alias precedent
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `mockup-paragraph-coverage/scripts/lib/writer-extractor.ts`: refactor the paragraph line-loop into an exported reusable function (e.g. `extractParagraphsFromLines(lines: BodyLine[], file: string): WriterParagraph[]`) that `extractWriterParagraphs` calls; no behavior change — mockup fixtures must stay green.
- New `render-paragraph-coverage/` library:
  - `lib/types.ts` — report shapes, `RenderCoverageHalt` (mirror `CoverageHalt`)
  - `lib/handoff.ts` — resolve test-verify handoff → producer handoff → `project_path`/`dist_path`/`composition_maps_path` (image-slot pattern; NO build fallback — missing dist → `MISSING_DIST`)
  - `lib/html-files.ts` — walk dist, `routeFromFile` (copy image-slot's)
  - `lib/data-extractor.ts` — walk `src/data/**/*.json` minus `shared/` and `_*.ts`/`.ts`; collect `blocks[].content` strings recursively under `sections`/top-level section entries plus top-level `content`; split on blank lines; strip inline markdown (`[t](u)`→`t`, `**`/`__`/`~~`/backticks, `![alt](u)`→`alt`) then reuse paragraph splitting + `normalizeText`
  - `lib/route-pairing.ts` — D4 pairing rules
  - `lib/coverage-core.ts` — orchestrate, build report, `writeJsonReport(report, `${log_path}.render-coverage.json`, log_path)`
  - `run-coverage.ts` — `--handoff` CLI, exit 0/1/2
  - `verify-fixtures.ts` + `kit/fixtures/{fail-dropped-paragraph-nonfirst-route,pass-restored}/` — each fixture: `project/src/data/pages/*.json`, `project/dist/**/index.html`, `composition-maps/custom/*.json`, `expected.json`; materialize handoffs in `.tmp` like the mockup verifier
  - `INDEX.md` — contract doc mirroring the mockup INDEX
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — rewrite per criterion 5
- `package.json` — script + `framework:verify:core` entry

## 5. Do-not, reasons and exceptions

- Do NOT compare writer markdown files — census source is extracted `src/data` JSON (D1); writer comparison is the mockup gate's job.
- Do NOT add a build fallback — the census verifies an existing build; missing dist is a halt, not a rebuild.
- Do NOT change `matchParagraph`/`normalizeText` semantics — mockup gate behavior is locked by its own fixtures.
- Do NOT write the report to `log_path` — A99: the skill run owns the log.
- Do NOT census `src/data/shared/*` — shared projections aren't route content.
- Do NOT weaken the mockup library's exported API — only add exports.
- Return a mismatch with evidence instead of changing an interface or scope; exception: a revised brief from B.

## 6. Ordered steps

1. Refactor `writer-extractor.ts` export; run mockup `verify-fixtures.ts` → green (red/green: it must stay green, proving no behavior change).
2. Write the new library modules bottom-up: types → html-files → data-extractor → route-pairing → handoff → coverage-core → run-coverage.
3. Write fixtures + `verify-fixtures.ts`; run it → both fixtures pass.
4. Rewrite `render-coverage.md`.
5. Wire `package.json`; run the new script once.
6. Run the changed-tests command.

Advisory size: ~12 files, under 50 turns.

## 7. Commands

`AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity && bun run contracts:verify`

Targeted: `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` and `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts`

## 8. Done-when, evidence and report

All acceptance criteria pass with pasted command output; fixture red/green shown (fail fixture exits 1 naming the non-first route, pass fixture exits 0).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
