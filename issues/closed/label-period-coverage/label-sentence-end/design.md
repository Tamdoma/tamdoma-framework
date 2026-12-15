# Design: label-sentence-end

## Binding decisions, verbatim

### Signposts (issues/chart/label-period-coverage/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-15, not operator words: 1a 2a 3a 4a.

1a by speed (standing value) and the observed cost in #1066. 2a by the operator's standing words "Can we use less code than needed, and can we actually remove redundant code that is causing these problems?". 3a by evidence: the stored-type limit and the 2026-12-14 decision. 4a by the operator's standing words quoted in Q4. Rejected: 1b and 1c (no outcome gain), 2b (the loss returns), 3b (live access, reopens a settled decision), 4b (slow runs).

Traps avoided: 1a small settled fixes idling behind open decisions; 2a a guard stacked on a silent loss; 3a breaking stored block types; 4a proofs that pass by count while the wrong content is seeded.

Nothing dropped.

### label-rule (issues/chart/label-period-coverage/forks/label-rule.md `## Taken`)

A's pick under Full autopilot, 2026-12-15, not operator words: O2, decided by evidence and signpost 2a.

Final shape, both in the shared matcher (`_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`):

1. The label test refuses a pair only at a real sentence end inside the label: any `!` or `?`, or a period followed by whitespace, closing quotes or brackets between them included. A period after dr, mr, mrs, ms or prof is not a sentence end. A name that ends in an initial ("Marine G.:") needs no exception, because a colon follows its period. Tried form: `/[!?]|(?<!(?:^|\s)(?:dr|mr|mrs|ms|prof))\.[^\p{L}\p{N}]*\s/u`.
2. The label side also counts as rendered when it is the last text of the page, where the page text has lost its own closing punctuation. It is compared with the end of the page text only, never as a shortened label anywhere.

The body rule, the single ": " separator, the 80-character bound and both-sides-must-render stay as they are.

Rejected: O1 (a wrong price passes, map-rebuttal R1 and map P2), O3 ("Dr. Smith" still misses in the render check, R2), O4 (changes every sentence unit and can newly fail prose such as "vitamin C. It helps"). An exception for middle initials ("John D. Smith") was tried and dropped after leaf review 1 F1: it lets "Valid for plan A. Price: $49" pass on a page that shows $79, and no report asks for it.

### Standing design

/home/ivan/.akrogon/releases/d7be566b6798b62db552b305cdbd410cbd0ca1d7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the result of the rule is locked. The pattern above is the tried form, and an equal simpler form may replace it. Criteria 1 and 2 are steps in the kept split-label-body fixture and its command test. Criteria 3 and 4 are steps beside the kept label-body cases of composition-spine stage 12. The keep reason: a later edit to the one shared rule can drop names again, or let a wrong price pass, while the kept period-free label cases stay green. Add no test file and run no full test suite while building (operator, 2026-12-10). Run tests in the background with no visible window.

## Held disagreements

- not a decision, the decision stands. Against label-rule: "Dr. Smith" also matches inside "Dr. Smithson", and at the end of the page "Ann G." matches inside "Joann G." (chart label-period-coverage, batch leaf-review-1, seat B, F2). Consequence: a page naming a different, longer name could pass. State: overruled by A at leaf review on 2026-12-15. Labels without a period match inside longer words today ("Maka Cava" in "Maka Cavazos", run 2026-12-15), and the report asks for the same treatment. A word boundary would change verdicts for every label.

## Leaf architecture

Owned surfaces:
- `_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`: `labelBodyPair` and its use in `matchSentence`.
- `_shared/libraries/mockup-paragraph-coverage/INDEX.md` step 10.
- `_shared/libraries/mockup-paragraph-coverage/kit/fixtures/edge/split-label-body` and its command test in `scripts/verify-fixtures.test.ts`. That test asserts the exact `missing=` count, and `expected.json` lists every sentence, so both change with each added item.
- `.claude/hooks/tests/composition-spine.test.ts`, the stage 12 label-body cases.

Consumers of the changed result:
- `mockup-paragraph-coverage/scripts/lib/coverage-core.ts` passes sentences already cut at punctuation plus whitespace. "Dr. Smith: text" arrives as "dr." (skipped by the 12-character floor) and "smith: text" (matched), before and after this leaf.
- `render-paragraph-coverage/scripts/lib/coverage-core.ts` `matchParagraph` passes whole paragraphs and typed values, and tries a run of adjacent words after a MISSING. So criteria 3 and 4 need other words between the two parts.
- The page text (`mockup-extractor.ts` through `normalizeText`) loses its outer punctuation once, at its two ends. That is why only the end of the page needs the second comparison.

Exclusions:
- A middle initial ("John D. Smith") with other words between name and text stays MISSING in the rendered-page check, as today.
- `normalizer.ts` `splitSentences` stays unchanged. It also sets the units for the invented count, and joining "vitamin C. It helps" would newly fail real prose.
- A mockup that drops "Dr." still passes, because the 12-character floor skips the cut piece. That is its own report.
- The proper-noun check, quotation marks in copy, and `find-repeated-passages.ts` do not use this matcher.
- The rule keeps one definition, in matcher.ts. The kept sole-owner test enforces it.
