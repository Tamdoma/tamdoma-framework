# Mockup coverage and split "Label: body" items (#912)

## Question

1 · Where does the split "Label: body" rule live?
- 1a (recommended) The shared matcher derives the pair from `sentence.normalized`; delete `WriterSentence.pair`, `labelBodyPair` and both `pair` spreads in render `data-extractor.ts`.
- 1b Keep the field and set it in the mockup writer extractor too.

2 · Does the mockup matcher also take the render census's word-stream fallback?
- 2a (recommended) No.
- 2b Yes.

### Carries

Signposts 1a (one home per fact), 4a (no re-judging of passed work). Closed #771 is the render-side counterpart.

## Findings

- Maps and rebuttals: slots/map-*.md, map-merged.md, map-rebuttal-B.md R2-R3, map-rebuttal-C.md.
- `matcher.ts` `matchSentence` runs `pairMatches` only when `sentence.pair` is set; only render `data-extractor.ts` (`toTypedResult`, `toRenderedParagraph`) sets it, on every paragraph; mockup `writer-extractor.ts` `emitBlock` never does (A,B,C, inspected code).
- On the mockup side `sentence.text` is raw markdown, so `**Label:** body` holds no `: `; `sentence.normalized` holds `label: body` (B,C).
- The census's own INDEX.md says "The mockup gate's matcher is unchanged" for the word-stream fallback (C).

## Taken

A's pick under full autopilot, not operator words: 1a with the pair derived from `sentence.normalized` (B,C; A changed from `text` on R2), 2a. (A,B,C)

Reason: the rule moves to the one function both gates call, so both behave the same and the field and its producer go (signposts 1a). The change only turns MISSING into MATCHED, so no passed work is re-judged (4a). Rejected 1b: duplicates the rule in a second producer. Rejected 2b: loosens every mockup sentence and is not needed for split items (B,C). Standing dissent: none.

Binding avoidance mechanisms:
- The body side must still render: a mockup with the body removed reports MISSING.
- Fixture labels are strings that appear nowhere else on the fixture page, so a pass cannot come from a short label matching inside other words (B R3).
- The render census fixture suite passes unchanged, proving the field deletion changed nothing there.
- `mockup-paragraph-coverage/INDEX.md` algorithm text states the split rule.
