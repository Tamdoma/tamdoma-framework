# Plan: mockup-coverage-library

Fix the mockup-paragraph-coverage library so the gate compares sentences and works on real mockups, and make design-create-mockup run it itself. Debate off (`debate: 'no'`); synthesized directly from brief + locked design. Locked design: sentences for the mockup gate (operator "1a"), paragraphs stay with the sibling render-census leaf.

## Decisions

- **D1 — Sentence granularity.** The comparison unit becomes the normalized sentence. `writer-extractor` emits text blocks (paragraphs, list items, table rows, blockquote parts) and `normalizer.splitSentences` splits each block on `(?<=[.!?])\s+` after normalization. Both sides split identically, so over-splitting is self-correcting under substring matching: a fragment of a real sentence still matches inside the longer counterpart. Rename `WriterParagraph`→`WriterSentence`, `paragraphs`→`sentences` in types/report; `expected_paragraphs`→`expected_sentences` in fixtures.
- **D2 — Markdown stripping lives in `normalizeText`.** One symmetric strip point used by writer units, mockup corpus, and fixture corpus checks: `[text](url)`→`text`, `![alt](src)`→`alt`, inline `` ` ``/`*`/`_` removed, leading `>` and table `|` removed. Line-level structure (fences, headings, list markers, table rows, blockquote lines, comments) stays in `writer-extractor`.
- **D3 — `<!-- ... -->` comment lines are skipped entirely in `writer-extractor`.** They are not prose and not blank lines, so a comment between a `mockup-skip` marker and its target does not trigger `MARKER_NO_TARGET`. `<!-- METADATA -->` still terminates the body. Single-line comments only; multi-line comment residue is a documented limitation.
- **D4 — Table rows and blockquote parts are units.** A `|`-delimited line is one unit; the header row and `---` separator row are skipped. A blockquote is split into parts at blank `>` lines (blank line inside a blockquote = part boundary); each part is one unit. This is what lets card layouts and footer attributions pass.
- **D5 — `pages` filter.** `extractWriterFiles(contentPath, pages?)` drops manifest units whose `page_id` is not in `pages`. In `per-page-mockup` mode, `pairMockups`/`assertNoUnmatchedWriters` scope to the same filter: HTML files outside the filter are skipped (not `PAIRING_UNMATCHED_FILE`), writers in the filter still require their HTML. Filter source: `--pages` CLI flag first, else `inputs.pages` from the producer handoff, else all units. `variant-fan-out` filters writers only; the `variant-NN-*` name check is unchanged.
- **D6 — Report path and stdout.** The JSON report writes to `<deliverable_dir>/_coverage-report.json` (underscore-prefixed working artifact, sibling to `_page-mockup-notes.md`). `outputs.log_path` is never written; it stays required on the test-verify handoff only as the emitter's inequality guard. `run-coverage.ts` prints exactly one line: `COVERAGE <pass|fail> matched=N missing=N invented=N`.
- **D7 — Invented count is informational.** `MockupCorpus` gains `sentences: string[]`; each mockup sentence ≥ `MIN_PROSE_CHARS` not contained in the paired writers' normalized text is invented. Reported per file as `invented: string[]` and counted in the summary; it does not change pass/fail. Writer-side comparison corpus = normalized full body text (headings, list items, skipped paragraphs included; comments/frontmatter excluded), so nav/footer boilerplate counts as invented but real writer copy never does.
- **D8 — Runner accepts producer or test-verify handoff.** Detect by shape: `inputs.phase_handoff_path` → verifier (existing two-hop), `inputs.content_path` → producer (direct). This is what lets the mockup subroutines invoke the gate on their own handoff without fabricating a verifier handoff.
- **D9 — In-skill gate invocation.** `build/page-builder.md` gains a post-write step running `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <master_handoff_path> --pages <page_type>`; exit 1 = FAIL finding listing missing sentences, exit 2 = HALT. `finalize/page-assembler.md` gains the same run without `--pages` (full handoff filter) as a blocking validation step before the execution log. Content rules added to page-builder Step 6: no headings inserted inside a writer paragraph, attributions verbatim.
- **D10 — Fixture harness becomes `bun:test`.** `scripts/verify-fixtures.ts` → `scripts/verify-fixtures.test.ts` (one `test()` per fixture directory, same assertion logic plus `expected_sentences`, optional `invented_count`, report-path assertion at `mockups/_coverage-report.json` with cleanup, `pages` passthrough into the generated producer handoff, and one CLI-level test spawning `run-coverage.ts` to assert the stdout line). `package.json` script `validators:verify-mockup-coverage-fixtures` repointed to `bun test <path>` so `framework:verify` is untouched.

## Read first

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` — contract doc to update
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{coverage-core,writer-extractor,normalizer,pairing,matcher,mockup-extractor,types,skip-marker}.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/{run-coverage,verify-fixtures}.ts`
- `.claude/skills/_shared/libraries/report-emitter/index.ts` — `writeJsonReport(report, path, logPath)` guard
- `.claude/skills/design-create-mockup/subroutines/{build/page-builder.md,finalize/page-assembler.md}`
- `issues/chart/website-run-defects/INTAKE.md` F21/A47–A49 — defect evidence
- Fixture examples: `kit/fixtures/known-pass/basic`, `edge/per-page-mockup-pair`, `edge/heavy-markup`

## Interfaces

- `normalizeText(text)` — unchanged signature, now markdown-stripping.
- `splitSentences(normalized: string): string[]` — new export from `normalizer.ts`.
- `extractWriterFiles(contentPath: string, pages?: string[]): WriterFile[]` — `WriterFile` gains `normalized_text: string`; `paragraphs`→`sentences: WriterSentence[]`.
- `extractMockupCorpus(file): MockupCorpus` — gains `sentences: string[]`.
- `pairMockups(dir, writers, mode, pages?)`, `assertNoUnmatchedWriters(dir, writers, mode, pages?)`.
- `runCoverage(handoffPath: string, pages?: string[]): CoverageReport` — accepts either handoff shape; report gains `matched_count`, `missing_count`; `MockupFileReport` gains `invented: string[]`.
- CLI: `run-coverage.ts --handoff <path> [--pages <csv>]`.

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `kit/fixtures/defects/pages-filter/` (new) | Producer handoff carries `pages: ["homepage"]`; manifest has homepage+about; mockups has `homepage.html`+`about.html`; about writer prose absent from about.html. Post-fix expected: `status: pass`, `mode: per-page-mockup`, `checked_files` = homepage only. Pre-fix: fails (about halts/fails). |
| 2 | `kit/fixtures/defects/section-comment/` (new) | `<!-- section: hero -->` comment line between writer paragraphs; mockup contains real prose only. Post-fix: `pass`. Pre-fix: comment text reported MISSING → `fail`. |
| 3 | `kit/fixtures/defects/table-blockquote-units/` (new) | Writer table (header + 2 rows) and a `>` quote + blank `>` + `> — attribution`; mockup renders rows in separate cards and attribution in a footer. Post-fix: `pass`. Pre-fix: whole-block units MISSING → `fail`. |
| 4 | `kit/fixtures/defects/markdown-stripped/` (new) | Writer paragraph with `[link](url)`, `**bold**`, `` `code` ``; mockup renders plain text. Post-fix: `pass`. Pre-fix: `fail`. |
| 5 | `kit/fixtures/defects/sentence-split/` (new) | Two-sentence writer paragraph; mockup splits sentence 2 into a separate card. Post-fix: `pass`. Pre-fix: `fail`. |
| 6 | `scripts/verify-fixtures.ts` | Minimal edit: pass `pages` from `expected.json` into the generated producer handoff. Then run old harness → evidence that exactly the 5 new fixtures fail pre-fix. |
| 7 | `scripts/lib/normalizer.ts` | `stripMarkdown` inside `normalizeText`; export `splitSentences`. |
| 8 | `scripts/lib/types.ts` | Renames + `normalized_text`, `sentences`, `invented`, `matched_count`, `missing_count` fields. |
| 9 | `scripts/lib/writer-extractor.ts` | Comment-line skip, table-row units, blockquote-part units, `pages` param, `normalized_text` per file. |
| 10 | `scripts/lib/mockup-extractor.ts` | `sentences` on corpus. |
| 11 | `scripts/lib/matcher.ts` | Sentence-unit matching (same logic, renamed). |
| 12 | `scripts/lib/pairing.ts` | `pages` param scoping per D5. |
| 13 | `scripts/lib/coverage-core.ts` | Handoff-shape detection, filter wiring, invented computation, counts, report to `<deliverable_dir>/_coverage-report.json`. |
| 14 | `scripts/run-coverage.ts` | `--pages` flag, one-line stdout summary. |
| 15 | `scripts/verify-fixtures.test.ts` (rename of #6 file) + `package.json` | `bun:test` conversion, new assertions per D10, script repointed. `bun test` green. |
| 16 | `INDEX.md` | Contract rewrite: sentence units, both handoff shapes, `--pages`, report path, stdout line, invented semantics, table/blockquote/comment rules. |
| 17 | `subroutines/build/page-builder.md` | Gate step after Step 7 + content rules per D9. |
| 18 | `subroutines/finalize/page-assembler.md` | Gate step before execution log + validation checklist entry per D9. |

## Verification

1. Pre-fix evidence: after step 6, `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` → the 5 `defects/*` fixtures fail, all 20 existing pass.
2. `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` → all fixtures pass post-fix.
3. Real CLI run: `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <fixture test-verify handoff>` → stdout shows the one-line summary and `<fixture>/mockups/_coverage-report.json` exists (artifact left by the run; the test cleans its own).
4. `bun run hooks:parity && bun run contracts:verify` (configured `test_changed` gate).
5. `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun` on the library scripts.

## Open limitations

- Direct-Mode `phases/whole-skill-page-mockups` inlines build+assemble and is not named by the brief; it does not self-run the gate. `test-verify/verify/mockup-content-coverage` remains the boundary gate for that path.
- Multi-line `<!-- ... -->` comments in writer files can leave residue text; single-line comments are the covered case.
- `test-verify/subroutines/verify/mockup-content-coverage.md` still says "paragraph"; functionally correct (it delegates to the runner) but wording is stale — flag for review, not edited (outside owned surface).

## Notes for review

- Brief criterion 4 says "the four defect fixtures"; five are planned (the four defects + one sentence-split proof for locked decision 1a). The sentence-split fixture is the concrete evidence for the locked granularity decision.
- `invented` counts mockup-side sentences absent from writer copy; it is reported, not gated — nav/footer boilerplate would otherwise fail every real mockup.
