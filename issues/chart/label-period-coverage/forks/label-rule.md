# Label rule

## Question

Q1. When does punctuation stop "label: body" from counting as a split pair?
Research: better-than-training, _shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts and both callers, read and run in memory 2026-12-15. The test refuses any label holding . ! or ?, so a name with an initial never pairs. It showed that the test also stops real misses from passing, so the question became which periods end a sentence, not whether to keep the test.

- O1. Delete the test. Reason: least code. Cost: "Adults only. Price: $49" passes on a page that shows $79.
- O2. Refuse a label only at a real sentence end: ! or ?, or a period followed by whitespace (closing quotes or brackets may sit between), except after dr, mr, mrs, ms, prof (first drafted with single-letter initials too). Reason: one pattern in the one shared rule fixes both gates. Cost: a five-word title list in the pattern.
- O3. O2 without the initial and title exception. Reason: no list. Cost: "Dr. Smith" still fails the render gate when other words sit between name and text.
- O4. Change the shared sentence splitter. Reason: would also keep "Dr." attached in mockups. Cost: changes every sentence count, and "vitamin C. It helps" would join into one unit and can newly fail.

### Carries

- Signposts 2a, 3a, 4a.
- slots/merged/map.md chart 1 and its rebuttal section.

## Findings

- Blind positions came from the shared map exchange. No separate notes batch was run. See slots/merged/map.md P1 to P6, R1, R2.
- The "Dr." piece that mockups skip, so a dropped title passes, is a different rule (the splitter plus the 12-character floor). It is filed on its own.
- The focused check (slots/label-rule-final-check-1-B.md, seat B, t6dp) found that a name that is the last text on the page still missed. Part 2 of the pick answers it.
- Standing dissent: none.

## Charting proofs

- 2026-12-15, free, local, no identity. `bun t3.ts` in the session scratch folder: the real normalizer, splitter and matcher with only the label test replaced in a scratch copy, main 4b52ec7220. 33 cases over both paths. Marine G., John D., Dr. Smith, John D. Smith and Dr. A. Smith match when name and text are both present, and miss when the text is gone. Wrong price (plain and quoted), "9 p.m." and a quoted question stay MISSING in the render path. A dropped "Dr." stays MISSING in the render path. Cleanup: scratch only. Limits: calls the functions directly, not the CLI or a built site.
- 2026-12-15, same setup, `bun t5.ts`: 39 cases with part 2 added. Last-on-page Marine G. and John D. match in both paths, and "John D." against "John Doe" stays MISSING. In the mockup path a short body such as "Price: $49" is skipped by the 12-character floor, before and after.
- 2026-12-15, after leaf review 1, `bun t6.ts`: the same cases without the middle-initial exception, plus "plan A." (MISSING), John Ž. (MATCHED) and a period-free "Maka Cava" against "Maka Cavazos" (MATCHED today, so names already match inside longer words). "John D. Smith" with other words between stays MISSING in the render path, as today.

## Taken

A's pick under Full autopilot, 2026-12-15, not operator words: O2, decided by evidence and signpost 2a.

Final shape, both in the shared matcher (`_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`):

1. The label test refuses a pair only at a real sentence end inside the label: any `!` or `?`, or a period followed by whitespace, closing quotes or brackets between them included. A period after dr, mr, mrs, ms or prof is not a sentence end. A name that ends in an initial ("Marine G.:") needs no exception, because a colon follows its period. Tried form: `/[!?]|(?<!(?:^|\s)(?:dr|mr|mrs|ms|prof))\.[^\p{L}\p{N}]*\s/u`.
2. The label side also counts as rendered when it is the last text of the page, where the page text has lost its own closing punctuation. It is compared with the end of the page text only, never as a shortened label anywhere.

The body rule, the single ": " separator, the 80-character bound and both-sides-must-render stay as they are.

Rejected: O1 (a wrong price passes, map-rebuttal R1 and map P2), O3 ("Dr. Smith" still misses in the render check, R2), O4 (changes every sentence unit and can newly fail prose such as "vitamin C. It helps"). An exception for middle initials ("John D. Smith") was tried and dropped after leaf review 1 F1: it lets "Valid for plan A. Price: $49" pass on a page that shows $79, and no report asks for it.
