# Found breaks in lock #771 on shapes its proof did not cover

## Question

Q1. Lock #771 D5 does not adopt blank-line splitting of typed values ("not needed on this site"). On Korvat, `listing-grid.filterIntro` renders its two blank-line paragraphs in two places: 12 false misses that the word stream cannot join. Adopt the split as a dated correction, or keep D5?

Q2. Lock #771 D3's word stream drops every non-letter, non-digit character, so `25,5 cm` in data matches `255 cm` on the page. Keep the stream as locked, or keep decimal punctuation between digits on both sides?

### Carries

- Lock #771 (forks/decision-771.md) D3, D5. Operator door words 2026-11-20 (INTAKE.md): "The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart."
- Signposts 2a: a found break on a shape the lock's proof did not cover gets a done-criterion with one right answer and A's dated correction.

## Findings

- Blind maps slots/map-A.md F5, map-B.md F3 and F6, map-D.md F5; merge forks-merged.md; rebuttals; final checks (2026-11-20, better-than-training: scratch probes on main plus lock hunks).
- Q1: Korvat trace toggled 12 misses (seed #771); B and D probes reproduce the miss with Buffalo's code; split passes and a removed part fails, 19/19 fixtures (D). D final check G1: the split must run after `stripHtmlComments`, else a comment holding a blank line yields 2 false misses.
- Q2: B probe: data `25,5 cm` vs page `255 cm` MATCHED under Buffalo `matchParagraph`, MISSING under exact match; D probe R1 confirms, R2 and Korvat breadcrumb still pass. Costs: R3 `14250` vs `14.250` misses; R4 a sentence period glued between digits (`<b>2019.</b><b>5 godina</b>`) misses (D); a decimal split by whitespace between elements (`<b>25,</b> <b>5 cm</b>`) misses (B final check F2). B final check F3: the kept comma counted toward the 12-character floor (`Price 1234,56`); eligibility counts letters and digits only.
- D: Buffalo's real site rerun (134 routes): lock hunks 0 missing of 14064; with both corrections and the action rule 0 missing of 14143, 0 unclassified.
- Fixture copy: Buffalo's `pass-word-stream-match` and `fail-word-stream-drop` hold a real client review and reviewer name (D, B); signposts hard limit forbids them in fixtures.

## Taken

A's picks under full autopilot, 2026-11-20, not operator words, recorded as dated corrections to lock #771 under the operator's door words 2026-11-20 ("unless you find a mistake. Then you can fix it yourself in the chart") and signpost 2a. The lock text in forks/decision-771.md is unchanged.

Q1: 1a. In `buildParagraphs`, each typed value is comment-stripped, CRLF-normalized, then split at blank lines; each non-empty part is its own typed, atomic paragraph with a unique id. Reason: D5's stated reason is Buffalo-only; on the seed's own site it leaves 12 false misses the `repairs: []` gate cannot close. Rejected 1b.

Q2: 2a. In `wordStream`, first remove every `.` or `,` not flanked by a digit on both sides, then drop every other character that is not a letter or digit; applied to data and page alike; the 2-word and `MIN_PROSE_CHARS` eligibility counts letters and digits only. Reason: the lock's own claim that a changed word still misses fails for numbers; a tenfold size error would pass. Rejected 2b.

Binding avoidance mechanisms: fixtures with invented copy only (no real review text or reviewer names; Buffalo's three fixture scenarios ported with invented copy); pass fixture: two-place typed value incl. a comment holding a blank line; fail fixture: one typed part (short, `Od 49 €`) removed; fail fixture: `25,5 cm` data vs `255 cm` page; pass: `25,5` split across adjacent elements and the Korvat breadcrumb with `25,5 cm`; fail: `Price 1234,56` style 11-letter value below the floor stays exact-only.

Accepted costs: `14250` vs `14.250`, a sentence period glued between digits, and a decimal split by whitespace between elements miss.

Standing dissent: none.

Correction 2026-11-20, A's, from leaf review (B F2, D D3, D D4), restating Q2 without a new mechanism: retain Unicode letters and digits plus a period or comma whose immediate neighbors are digits, and drop every other character; apply this to both normalized strings; the 2-word test counts whitespace-separated tokens of the normalized text that hold a letter or digit, as in the lock's code; only letters and digits count toward the 12-character floor; the stream match is contiguous on the paired page. The avoidance pass case reads: `25,5` split across adjacent inline elements with no whitespace between them passes (a split across table cells or spaced elements is the accepted cost).
