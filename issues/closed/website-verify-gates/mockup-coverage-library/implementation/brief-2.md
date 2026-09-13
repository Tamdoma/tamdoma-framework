# Sub-brief 2: library fix + bun:test harness

## 1. Goal

Implement plan.md D1–D8 and D10 in the mockup-paragraph-coverage library: sentence-granularity matching, `pages` filter, comment/table/blockquote/markdown handling, invented count, report under deliverable dir, stdout summary, dual handoff shapes — and convert the fixture harness to `bun:test`.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` passes all 25 fixtures (20 existing + 5 `defects/*` from brief-1).
2. `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <path>` accepts a producer handoff (`inputs.content_path`) or a test-verify handoff (`inputs.phase_handoff_path`), prints exactly one line `COVERAGE <pass|fail> matched=N missing=N invented=N`, writes `<deliverable_dir>/_coverage-report.json`, never writes `log_path`. A CLI-level test in the .test.ts spawns the runner against a fixture and asserts the line format and report file.
3. `--pages <csv>` CLI flag overrides `inputs.pages`; without either, all units are checked.
4. `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun` on the library scripts passes.
5. `package.json` script `validators:verify-mockup-coverage-fixtures` runs the .test.ts via `bun test`; `framework:verify` chain unchanged otherwise.

## 3. Read-first list

- `issues/open/website-verify-gates/mockup-coverage-library/plan.md` — D1–D10 are binding
- `scripts/lib/{coverage-core,writer-extractor,normalizer,pairing,matcher,mockup-extractor,types,skip-marker}.ts`
- `scripts/{run-coverage,verify-fixtures}.ts`
- `.claude/skills/_shared/libraries/report-emitter/index.ts` (`writeJsonReport(report, path, logPath)` throws if paths equal — pass `producerHandoff.outputs.log_path ?? ''`)
- `kit/fixtures/defects/*` (from brief-1) and `kit/fixtures/edge/per-page-mockup-pair`
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `types.ts`: `WriterParagraph`→`WriterSentence`, `ParagraphStatus`→`SentenceStatus`, `ParagraphReport`→`SentenceReport`; `WriterFile.paragraphs`→`sentences` and gains `normalized_text: string`; `MockupCorpus` gains `sentences: string[]`; `MockupFileReport.paragraphs`→`sentences` and gains `invented: string[]`; `CoverageReport` gains `matched_count`, `missing_count`. Update all references.
- `normalizer.ts`: `normalizeText` additionally strips markdown — `[text](url)`→`text`, `![alt](src)`→`alt`, remove inline `` ` ``/`*`/`_`, strip leading `>` and `|` characters. New export `splitSentences(normalized: string): string[]` splitting on `(?<=[.!?])\s+`, dropping empties.
- `writer-extractor.ts`:
  - Skip single-line `<!-- ... -->` comment lines entirely (not prose, not blank — a comment between a `mockup-skip` marker and its target does not trigger `MARKER_NO_TARGET`). `<!-- METADATA -->` still ends the body.
  - Table rows: a trimmed line starting with `|` is one unit; skip the header row (first `|` line of a table block) and `---` separator rows. Track table state; reset on non-table line.
  - Blockquotes: lines starting with `>` form one block; a `>`-only (blank quote) line splits the block into parts; each part is one unit. Strip the `>` prefix.
  - After building each text block, emit one `WriterSentence` per `splitSentences(normalizeText(block))`; a `pendingSkip` applies to every sentence of the block it precedes. `id` = `${file}:${line}:${index}`.
  - Signature: `extractWriterFiles(contentPath: string, pages?: string[]): WriterFile[]` — drop units whose `page_id` is not in `pages` when provided. `normalized_text` = `normalizeText` of all non-comment body lines joined (includes headings, list items, skipped paragraphs).
- `mockup-extractor.ts`: corpus gains `sentences: splitSentences(normalized)`.
- `matcher.ts`: rename to sentence units (`matchSentence`, `sentenceReport`); logic unchanged.
- `pairing.ts`: `pairMockups(deliverableDir, writers, mode, pages?)` and `assertNoUnmatchedWriters(..., pages?)` — in `per-page-mockup` mode with a filter, HTML files whose page_id is outside `pages` are skipped (no halt); writers inside the filter still require their HTML. `variant-fan-out` unchanged except writers arrive pre-filtered.
- `coverage-core.ts`: `runCoverage(handoffPath, pages?)` — read JSON once; `inputs.phase_handoff_path` present → test-verify shape (existing two-hop), else producer shape (`inputs.content_path` required). Effective filter = `pages` arg ?? `producerHandoff.inputs.pages`. Per pair: sentence reports as today; `invented` = corpus sentences with normalized length ≥ `MIN_PROSE_CHARS` not contained in the concatenated `normalized_text` of the pair's writers. Report gains `matched_count`/`missing_count` (counts across all file reports). Write via `writeJsonReport(report, join(deliverableDir, '_coverage-report.json'), logPath ?? '')`.
- `run-coverage.ts`: parse `--handoff` (required) and `--pages` (optional csv); print `COVERAGE ${report.status} matched=${report.matched_count} missing=${report.missing_count} invented=${report.reports.reduce((n,r)=>n+r.invented.length,0)}`; exit 0/1/2 as today; update usage string.
- `verify-fixtures.ts` → `verify-fixtures.test.ts` (git mv): wrap each fixture dir in `test(name, ...)` from `bun:test`; keep all assertions; rename `expected_paragraphs`→`expected_sentences` (update `edge/setext-heading` and `known-fail/dropped-paragraph` expected.json — their single-sentence texts still match); add optional `invented_count` assertion (sum of `invented` lengths); report assertion becomes `existsSync(join(path,'mockups','_coverage-report.json'))` and that file is removed in cleanup; keep `producer_inputs` spread and the `!existsSync` log guards; add one `test` spawning `bun run-coverage.ts --handoff <tmp test-verify handoff>` for `known-pass/basic` asserting stdout matches `/^COVERAGE pass matched=\d+ missing=0 invented=\d+$/` and exit 0 (write its own `.tmp` handoffs like `runFixture` does, clean up after).
- `package.json`: `"validators:verify-mockup-coverage-fixtures": "bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts"`.

## 5. Do-not

- Do not change pass/fail semantics: invented count is informational only; `mockup-skip`, `MIN_PROSE_CHARS`, halt codes unchanged.
- Do not touch `test-verify/` skill files, `image-slot-coverage`, or `report-emitter`.
- Do not add dependencies or new files beyond the rename.
- Do not edit subroutine docs or INDEX.md — brief-3 owns docs.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. types.ts renames + fields.
2. normalizer.ts (markdown strip + splitSentences).
3. writer-extractor.ts (comments, tables, blockquotes, pages, sentences, normalized_text).
4. mockup-extractor.ts, matcher.ts, pairing.ts.
5. coverage-core.ts, run-coverage.ts.
6. Harness conversion + fixture expected.json renames + package.json.
7. Run `bun test` on the .test.ts until green; run tsc.

Advisory size: ~10 files, under 60 turns.

## 7. Commands

`AKROGON_BASE=dc6688cb7813a1607919f172d3d9706f75a6a743` then `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` — plus the `bun test` and `tsc` runs in criteria 1 and 4 (the real evidence).

## 8. Done-when, evidence and report

All criteria met; paste `bun test` summary and the CLI test output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
