## Binding decisions, verbatim

### Seed decision #815 (issues/chart/review-by-template/forks/seed-815.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#815, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Inline HTML in render coverage (issues/chart/review-by-template/forks/inline-html.md)

A's pick under full autopilot, 2026-11-22: Q1 a. Data strings go through the rendered side's text path (`node-html-parser` and `decodeHtml`), exported once from `mockup-extractor.ts` and called where `data-extractor.ts` calls `stripHtmlComments`. Cases: inline `<a class="tel">` and `<span class="num">` strings from Buffalo's home data match their rendered text; an entity such as `&amp;` matches; a literal "< 5 minutes" stays text. Reason: signpost 3a, one rule for both sides; it also fixes entities. Rejected: b (second weaker rule), c (changes mockup and writer sides #771 kept byte-identical). No dissent.

Correction 2026-11-22 (A, after ../slots/forks-final-check-C.md 1 and forks-final-check-B.md): the text conversion runs on each line or paragraph after `data-extractor.ts` splits it, so newline-based paragraph, list and table splitting is unchanged. Known parser limit kept as a stated limit, not a case: "a<b then text" (a `<` directly followed by a letter with no `>`) loses the rest of the string.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the leaf is script-only, so each criterion is proven by the existing fixture runners at the real CLI boundary (no new runner, no machinery). Criterion 1 is the bug fix shown failing before and passing after. The text function is the one rule both sides share (writer and checker share one rule definition). No model or outside stage.

## Leaf architecture

Owned: `render-paragraph-coverage/scripts/lib/data-extractor.ts` (`buildParagraphs`, `toTypedParagraph` and the label/body pairing input), `mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` (export a string-level text function built from what `extractMockupCorpus` does: `node-html-parser` `parse`, `decodeHtml` from `shared/html-entities.ts`), one new fixture directory under `render-paragraph-coverage/kit/fixtures/`.

Changed state: data-side paragraph text loses tags and gains decoded entities. Consumers: `coverage-core.ts` `matchParagraph` and `wordStream` (compare data text to rendered text, the intended change); `labelBodyPair` (sees text without attributes). `stripHtmlComments` and `stripInlineMarkdown` stay for markdown and comments unless the text function covers comments; Open for the plan: whether `stripHtmlComments` becomes redundant once the parser drops comments.

Order: the conversion runs after the newline-based line and paragraph splitting, because `structuredText` collapses raw blank lines (C final check 1); splitting of lists, tables and typed paragraphs is unchanged.

Stated limit: a `<` directly followed by a letter with no closing `>` ("a<b then text") loses the rest of the string under `node-html-parser` 6.1.13 (observed 2026-11-22); no case is added for it.

Exclusions: shared `normalizeText` in `normalizer.ts` and `writer-extractor.ts` are unchanged (#771 kept the mockup and writer sides byte-identical); the partial named-entity table in `shared/html-entities.ts` is unchanged.
