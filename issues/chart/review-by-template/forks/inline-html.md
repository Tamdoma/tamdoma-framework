# Inline HTML in render coverage

## Question

Q1 Where is #815 fixed? (a) data strings turned into text by the same parser path the rendered side uses (`node-html-parser` plus `decodeHtml`, one exported function); (b) a regex tag strip in `data-extractor.ts`; (c) a tag strip inside shared `normalizeText`.

### Carries

- Locks: forks/seed-815.md; signpost 3a.

## Findings

See ../slots/map-A.md, map-B.md, map-C.md and ../slots/forks-merged.md.

## Taken

A's pick under full autopilot, 2026-11-22: Q1 a. Data strings go through the rendered side's text path (`node-html-parser` and `decodeHtml`), exported once from `mockup-extractor.ts` and called where `data-extractor.ts` calls `stripHtmlComments`. Cases: inline `<a class="tel">` and `<span class="num">` strings from Buffalo's home data match their rendered text; an entity such as `&amp;` matches; a literal "< 5 minutes" stays text. Reason: signpost 3a, one rule for both sides; it also fixes entities. Rejected: b (second weaker rule), c (changes mockup and writer sides #771 kept byte-identical). No dissent.

Correction 2026-11-22 (A, after ../slots/forks-final-check-C.md 1 and forks-final-check-B.md): the text conversion runs on each line or paragraph after `data-extractor.ts` splits it, so newline-based paragraph, list and table splitting is unchanged. Known parser limit kept as a stated limit, not a case: "a<b then text" (a `<` directly followed by a letter with no `>`) loses the rest of the string.
