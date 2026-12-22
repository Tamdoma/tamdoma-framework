# Name start

## Question

Q1. How does the mockup check notice a dropped title or initial?
Research: better-than-training, normalizer.ts, matcher.ts, writer-extractor.ts and both coverage cores, read and run in memory 2026-12-16. The splitter cuts after "Dr." and the 12-character floor skips the piece. It showed that the skip, not the split, loses the name.

- O1. Whole paragraph as the unit. Cost: breaks the kept fixture that lets a mockup split a paragraph over two cards.
- O2. Join every short piece to the next one. Cost: newly fails "Fast. Friendly. Local." shown as three chips, and needs a looser match rule.
- O3. Teach the splitter names. Cost: newly fails "Take vitamin C. It helps recovery." and the heading form of "John D. Smith".
- O4. Drop the 12-character floor. Cost: short standalone copy must appear, which two kept fixtures rule out.
- O5. Keep the floor, but require each short piece inside a longer block somewhere on the page. Cost: any other "Dr." on the page satisfies it.
- O6. A short piece that ends in a title or an initial is checked together with the rest of the name instead of being skipped. Cost: five known titles only.

### Carries

- Signposts 3a, 4a, 5a.
- issues/chart/label-period-coverage/forks/label-rule.md: the pair rule and its wrong-price negatives stay.

## Findings

- Merged notes, rebuttal and their grounds: slots/merged/map.md. Final check: slots/name-start-final-check-1-B.md (seat B, t6gy).
- Final check outcomes: F2, F3 and F4 changed the shape (the whole name up to the colon is compared, an opening bracket or quote may precede the title, outer punctuation is stripped). F1 ("Dr. Smithson" contains "Dr. Smith") is the limit the label-sentence-end leaf already accepted for every label. F5 ("5 ms." read as a title) is accepted as rare.
- Leaf review 1 (slots/merged/leaf-review-1.md) widened the join to the surname and the start to any quote.
- Standing dissent: none on the pick. B's O5 is dropped on a verified ground: the homepage of a real client (clinique-la-roya) names "Dr." four times, so one dropped title would pass.

## Charting proofs

- 2026-12-16, free, local, no identity, framework main 36a8a264a5, scratch export of the tree. `bun charting-cases.ts <tree>` on base and on slots/charting-diff.patch: 46 cases. Dropped "Dr.", dropped "John D.", dropped "D." alone, "Dr." borrowed from another person, a bracketed "(Dr. Smith)" and a standalone "Dr. Li" are MISSING with the change and pass today. The same names render as MATCHED with name and text in separate elements, also with words or a dash between them. Short leads, chips, hours, prices and split cards are unchanged.
- Same tree: 41 tests of verify-fixtures.test.ts, the render fixtures and the refine fixture pass with the change. Six real client mockups show no new miss except text the mockup does not hold.
- Cleanup: scratch only. Limits: the case file calls the functions directly, not the command.

## Taken

A's pick under Full autopilot, 2026-12-16, not operator words: O6, decided by signpost 3a and the evidence above.

In `writer-extractor.ts`, a piece shorter than the 12-character floor that ends in a title (dr, mr, mrs, ms, prof) or a single letter plus a period, and has a next piece, is no longer skipped. It is checked as the whole name: the next piece is added, and the one after it while the text still ends in a title or an initial, up to the first ": ", with outer punctuation stripped ("dr. ana horvat", "john d. smith", "dr. john d. smith"). Any character before the title or initial counts as a start except a letter, a digit or a period, so brackets and every kind of quote work. The next piece is still checked as today. A skip marker still wins. The report shows the joined name as the missing text.

The five titles become one constant that the matcher's pair rule and this rule share. `splitSentences`, the pair rule, the floor, the render check and the invented-text count keep their behaviour.

Accepted limits: a short sentence that ends in a single letter or "ms." ("Plan B.", "5 ms.") fails when a mockup separates it from its next sentence. A longer piece ("Alexandria D.") keeps its own separate check. Other abbreviations keep today's skip.

Rejected: O1 to O5 for the costs above.
