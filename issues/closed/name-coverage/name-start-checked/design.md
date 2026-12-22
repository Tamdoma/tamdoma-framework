# Design: name-start-checked

## Binding decisions, verbatim

### Signposts (issues/chart/name-coverage/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-16, not operator words: 1a 2a 3a 4a 5a.

1a by the evidence in #1073's own related-reports line. 2a by speed (standing value). 3a by the operator's words quoted in Q3. 4a by the settled 2026-12-15 pick. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a two charts deciding one review loop apart; 2a a small settled fix waiting behind open decisions; 3a a guard stacked on a silent loss; 4a live access and reopened decisions; 5a slow runs that pass by count.

Nothing dropped.

### name-start (issues/chart/name-coverage/forks/name-start.md `## Taken`)

A's pick under Full autopilot, 2026-12-16, not operator words: O6, decided by signpost 3a and the evidence above.

In `writer-extractor.ts`, a piece shorter than the 12-character floor that ends in a title (dr, mr, mrs, ms, prof) or a single letter plus a period, and has a next piece, is no longer skipped. It is checked as the whole name: the next piece is added, and the one after it while the text still ends in a title or an initial, up to the first ": ", with outer punctuation stripped ("dr. ana horvat", "john d. smith", "dr. john d. smith"). Any character before the title or initial counts as a start except a letter, a digit or a period, so brackets and every kind of quote work. The next piece is still checked as today. A skip marker still wins. The report shows the joined name as the missing text.

The five titles become one constant that the matcher's pair rule and this rule share. `splitSentences`, the pair rule, the floor, the render check and the invented-text count keep their behaviour.

Accepted limits: a short sentence that ends in a single letter or "ms." ("Plan B.", "5 ms.") fails when a mockup separates it from its next sentence. A longer piece ("Alexandria D.") keeps its own separate check. Other abbreviations keep today's skip.

Rejected: O1 to O5 for the costs above.

### Standing design

/home/ivan/.akrogon/releases/4ee72b8ada7468c83b141fcc4ab66591c9bea55c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the result of the rule is locked. The tried form is issues/chart/name-coverage/slots/charting-diff.patch, and an equal simpler form may replace it. Criteria 1 to 3 are items and mockups added to the kept split-label-body fixture and its command test. Criterion 4 is the existing kept fixtures plus a recorded run for the `Yes.` case. The fixture command already exits 1 on the base revision and its `expected.json` pools the sentences of all mockups, so the command test reads each verdict per mockup file from the report. Keep reason: a later edit to the splitter or the floor can drop names again while every kept case stays green, and no kept case holds a title or an initial that the splitter cuts. Add no test file and run no full test suite while building.

## Leaf architecture

Owned surfaces, under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`:
- `scripts/lib/writer-extractor.ts`, `emitBlock`: the only place a writer sentence is made.
- `scripts/lib/normalizer.ts` and `scripts/lib/matcher.ts`: the shared title constant only. `labelBodyPair` keeps its behaviour.
- `INDEX.md`: the algorithm steps and `## Prose Floor`.
- `kit/fixtures/edge/split-label-body` and its command test in `scripts/verify-fixtures.test.ts`. The test asserts exact counts and `expected.json` lists every sentence for every mockup, so both change with each added item.
- `.claude/test-growth/name-start-checked.md`: the test census reason, needed when the kept test file grows (see `label-sentence-end.md` beside it).

Consumers of the changed result:
- `scripts/lib/coverage-core.ts` counts the new row as matched or missing instead of skipped. `writer.normalized_text` and the invented count do not change.
- `matchSentence` reads `typed: true` as "check this below the floor". The mockup extractor sets it for name starts only. The render extractor already uses it for prices and stats.
- `design-create-mockup/scripts/verify-refine-fixtures.ts` searches the extracted sentences for applied text. The next piece is still emitted, so its search still finds what it found.
- `design-create-mockup/subroutines/build/page-builder.md` and `finalize/page-assembler.md` send readers to the report for missing sentences. They need no change.

Exclusions:
- The render check, `splitSentences`, the floor value and the HTML side.
- "Dr. Smith" found inside "Dr. Smithson": the accepted limit of label-sentence-end for every label.
- Titles outside the five, and a longer first piece such as "Alexandria D.".
