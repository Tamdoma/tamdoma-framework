# Merged: map (name-coverage)

Batch `map`. Relabelling skipped: one consultant return, B t6gy, session unknown at merge, collected 2026-12-16. Points carry seat letters.

## Cause

- M1 [A B]. `splitSentences` cuts after every period and `matchSentence` skips a piece under 12 characters, so "Dr." and "John D." are never checked. The skip is meant for short standalone copy and also hits fragments the checker made itself.

## Positions

- P1 whole writer block as the unit [A B reject]. Ground: the kept fixture defects/sentence-split lets a mockup put two sentences of one paragraph on two cards.
- P2 a piece under the floor joins the piece after it. A trailing short piece stays skipped. About 4 lines in `splitSentences`.
- P3 a list of titles and initials [A B reject]. Ground: another list, and it newly fails "Take vitamin C. It helps recovery."
- P4 no floor [A B reject]. Ground: list-paragraphs and short-prose-skipped are kept fixtures that allow short copy to be absent.
- P5 eligibility per block, presence per piece, short pieces need a literal match anywhere on the page [B].
- P2a (new, A's current leaning). P2, plus one condition in `matchSentence`: the sentence also matches when the page holds it with its first ": " replaced by a space. No render change, no moved fallback.

## Facts that changed an option

- F1 [B]. The render fallback strips symbols and word boundaries: "$49" matches "€49". Moving it into the mockup check would newly pass a wrong price. A's first pick (P2 plus the moved fallback) is dropped on this fact. P2a does not use it: "The price is $49" against "€49" stays MISSING (charting-cases.ts).
- F2 [A]. P5 finds "dr." in any other doctor's name on the page. "Dr. Smith" rendered as "Smith" beside "Dr. Jones" or "Dr. Lee" passes under P5 and fails under P2a. B's T3 names the same limit.
- F3 [B]. Stored report rows do not rebuild the original paragraph. Replays used the real extractor on current writer files.
- F4 [A]. P2a on a scratch export of 36a8a264a5: 41 coverage tests, the render fixtures and the refine fixture pass unchanged. Six real mockups: the only new miss is writer text edited after the mockup (B's E2 agrees).

## Newly failing shapes under P2a

- "John D. Smith" with another element between the name and the text. The render check refuses the same shape today.
- "Yes." or "Ready?" with a heading between it and the next sentence, or with its punctuation removed. The punctuation rule already applies to every longer sentence. The render check works on whole paragraphs and refuses the heading case later.

## Pitfalls

- N1 [A B]. Raw and normalized text are split separately and paired by index. The join measures the normalized length on both sides.
- N2 [B]. The wrong-price negatives of label-period-coverage stay. Proven in charting-cases.ts ("plan A", "kids only", "wrong currency").
- N3 [B]. Docs: the coverage INDEX.md owns the rule.

## Not carried

- B Q1, explicit name boundaries in writer markup: new contract for writers, extra moving part. P2a already requires the whole name together.
- B Q2, standalone "Dr. Li" stays skipped: kept floor for short standalone copy (P4 ground). Named as an exclusion.
- A's moved word fallback: F1.

## Open questions

- none

## Rebuttal (batch map-rebuttal, 2026-12-16; relabelling skipped, B t6gy)

- R1 [B] holds. The added ": " to " " condition also loosens the render check ("Adult: Fee: $49" against $490). P2a's condition is dropped.
- R2 [B] holds. Joining newly fails correct mockups ("Yes" without its period, three chips "Fast Friendly Local"). P2 and P2a are dropped.
- R3 [B] holds as a claim limit: the mockup check skips a trailing "Price: $49" before and after. The price negative belongs to the render check, which this chart leaves unchanged.
- R4 [B] holds as a limit: "Alexandria D." is long enough to be checked on its own today, so two people sharing the pieces pass. Unchanged, excluded by name.
- R5, R6 [B] hold against joining: report text shifts and invented text grows. Dropped with the join.
- R7 [B] stands against P1, P3, P4.
- P6 (A, after the rebuttal). Splitting, matching and the render check stay as they are. A short piece that ends in a title or an initial is checked together with the next word instead of being skipped. Tried in charting-diff.patch, cases in charting-cases.ts.
