# Implementation report: mockup-coverage-library

## What landed

Plan D1–D10 implemented across three worker briefs plus two B repairs.

- **Sentence granularity (D1):** writer blocks split via `splitSentences` on `(?<=[.!?])\s+`; types renamed `WriterParagraph`→`WriterSentence`, `ParagraphReport`→`SentenceReport`; report field `sentences`.
- **Markdown strip (D2):** `normalizeText` strips links/images/inline `` ` ``/`*`/`_`, `|`→space, leading `>`/`|`.
- **Comments (D3):** single-line `<!-- ... -->` skipped in writer extraction and excluded from `normalized_text` (B repair: worker had left comment text in the invented-check corpus).
- **Tables/blockquotes (D4):** table rows are units (header + separator skipped); blockquote parts split on blank `>` lines.
- **`pages` filter (D5):** `extractWriterFiles`/`pairMockups`/`assertNoUnmatchedWriters` scope by `--pages` CLI flag ?? `inputs.pages`; out-of-filter HTML skipped in per-page mode.
- **Report + stdout (D6):** report at `<deliverable_dir>/_coverage-report.json`; `log_path` never written; one line `COVERAGE <status> matched=N missing=N invented=N`.
- **Invented (D7):** informational per-file `invented[]` of mockup sentences ≥ MIN_PROSE_CHARS absent from paired writer text; `matched_count`/`missing_count` on report.
- **Dual handoff (D8):** `--handoff` accepts producer (`inputs.content_path`) or test-verify (`inputs.phase_handoff_path`) shape.
- **In-skill gate (D9):** `page-builder.md` Step 7.1 runs the gate with `--pages <page_type>`; `page-assembler.md` Step 6.5 runs it on the full handoff; both FAIL on exit 1, HALT on exit 2; content rules added (no headings inside writer paragraphs, attributions verbatim).
- **bun:test harness (D10):** `verify-fixtures.ts` → `verify-fixtures.test.ts`, one `test()` per fixture + CLI test; `validators:verify-mockup-coverage-fixtures` repointed; `expected_paragraphs`→`expected_sentences` in 3 fixtures.
- **B repair:** `mockup-extractor` uses `root.structuredText` (whitespace-preserving) instead of `root.text` — fixes merged-element text inflating `invented`.
- **External consumer fix:** `design-create-mockup/scripts/verify-refine-fixtures.ts` updated for the `sentences` rename; `test:mockup-refine` green.

## Evidence

- Pre-fix red: 5 `defects/*` fixtures FAIL, 20 existing PASS (worker-1 output, causes verified against runner reports).
- `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` → 26 pass, 0 fail.
- Real CLI run (producer handoff, `pages: ["homepage"]`): `COVERAGE pass matched=1 missing=0 invented=0`, exit 0, `_coverage-report.json` written under deliverable dir, no log writes. Artifact verified then cleaned.
- `bunx tsc --noEmit --strict ...` on library scripts + consumers → exit 0.
- `bun run hooks:parity` → 36 pass, 0 fail. `bun run contracts:verify` → ok (pre-existing warnings only).
- `bun run test:mockup-refine` → PASS.

## Known limitations

- `phases/whole-skill-page-mockups` (Direct Mode inline path) does not self-run the gate; `test-verify/verify/mockup-content-coverage` remains the boundary gate there.
- Multi-line `<!-- ... -->` comments in writer files can leave residue; single-line comments covered.
- `invented` counts boilerplate (nav/footer) by design; informational only.
- `test-verify/subroutines/verify/mockup-content-coverage.md` still says "paragraph" — stale wording, outside owned surface, flagged in plan notes.

## Unverified criteria

None.
