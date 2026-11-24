# Review A: render-coverage-inline-html

Base: `154753429c` — Reviewed head: `917d2fc02d` (4 commits: fixture, fixture correction, fix, trailer citation)

## Verdict: ready

## Evidence

- Criterion 1 + 2: `check pass-inline-html-c1-c2-v2: 0` — fixture passes with `missing_count 0`, `skipped_paragraphs 0`. Red-before: `check pass-inline-html-red-on-oldcode: 1` — `expected missing_count 0 for /, got 3` on old code at `2150e0a029` in a detached worktree.
- Criterion 3: `check render-fixtures-c3: 0` (29 PASS, 0 FAIL), `check mockup-fixtures-c3: 0` (44 tests). `data-extractor.ts`'s only new import is `extractHtmlText` from `mockup-extractor.ts`.
- Second `extractMockupCorpus` consumer not covered by the cheap verify: `check mockup-refine-consumer: 0` (`bun run test:mockup-refine` PASS).
- `akrogon verify`: `check cheap: 0` → `verify leaf d3b4345108: green`.
- Diff read in full: `mockup-extractor.ts`, `data-extractor.ts`, `INDEX.md`, all five fixture files.

## Judgment notes

- `extractMockupCorpus` delegates to `extractHtmlText` performing the identical four operations in the same order — byte-identical for the mockup side; verified by both fixture suites and the refine consumer.
- Post-split conversion in both paths matches the design correction: splitting (`stripHtmlComments`, `stripInlineMarkdown`, `extractParagraphsFromLines`, `\n\s*\n` typed split) is untouched. `pair`/`normalized` recomputed on attribute-free text, which removes a pre-existing defect where attribute text (e.g. `title="Note: x"`) could fabricate a label/body pair — direction is strictly better, in-scope.
- Empty-after-normalization paragraphs drop rather than report `SKIPPED:BELOW_MIN_PROSE_CHARS` — consistent with the typed path's pre-existing empty-drop, and a paragraph rendering as nothing cannot be "missing" from rendered text. No fixture asserted on such a paragraph (29 PASS).
- `stripHtmlComments` retention is correct: it still shapes splitting (multi-line comment → space → empty lines that flush buffers) even though `structuredText` also drops comments. Verified live that comments drop under `parse().structuredText` and that pre-split conversion merges `\n\n` paragraphs — the split-guard paragraphs in the fixture catch that violation (recorded red: `missing_count 2`).
- Design's stated `a<b` parser limit kept, no case added — matches the lock.
- `INDEX.md` step 5 documents the new path accurately; `test-verify/subroutines/verify/render-coverage.md` describes only the runner command and report codes — unaffected. No other doc page describes the data-side extraction steps (INDEX.md is the only one).
- Fixture hygiene: `meta` skipped by the walk, `arrival`/`note`/`heading` bind as bound-entry copy (typed path), `content` is prose; `unclassified` empty; `.page-map.json` generated at run time, not committed; rendered `dist` uses real escapes (`&lt;`, `&amp;`).
- Report is accurate: serial-solo, grants empty (no paid ops, consistent with `readiness.yaml`), rebase no-op. The recorded `git stash` incident restored cleanly with no state loss; the shared-stash mechanism already has a lesson line (2026-10-16), so no new line.
- `Test-Change:` citations: correction commit cites criterion 1 plus the floor cause for `home.json`; the follow-up empty commit covers `dist/index.html`. The change strengthens the fixture (skips are now caught by `skipped_paragraphs: 0` plus `missing_count 0`); old expectation contradicted the criterion's "reports missing" requirement — a legitimate test correction, not a weakened check.
- AREA.md files in diff: none.
- No model-choice steps, no live operations, no operator actions.

## Findings

None.
