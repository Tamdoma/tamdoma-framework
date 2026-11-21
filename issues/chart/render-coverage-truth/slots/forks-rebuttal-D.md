# Rebuttal D: render-coverage-truth forks

Slot D, 2026-11-20. Disagreements and missing evidence only. Probes ran in the session scratchpad against main plus lock hunks. No repo file was edited.

## New evidence for every fork: Buffalo's real site, rerun read-only

I ran `runCoverage` on Buffalo's built site (`website/dist`, 134 routes) with the report written to the scratchpad.

- Main plus lock hunks: pass, 0 missing of 14064 paragraphs, 0 unclassified.
- Main plus lock hunks plus all three candidate rules (A's narrowed action rule, the D5 split, B's decimal rule): pass, 0 missing of 14143 paragraphs, 0 unclassified. The split adds 79 paragraphs. 19 of 19 fixtures pass.

So none of the three corrections costs Buffalo a single finding. The merge has no real-site evidence for this.

## Settled by agreement

None.

## Fork action-ids

I drop my O1 and back A's merge candidate. I dispute O2.

- A's candidate is better than my O1. Probe R5: `callToAction: "Dodaj u košaricu"` removed from the page is still reported, where my O1 would skip it.
- The merge leaves out the candidate's remaining cost. Probe R6: a one-word label under an `…Action` name (`callToAction: "Kupi"`) removed from the page is not reported. The merge line says only that a label with spaces stays checked. The contract's label names (`LABEL_PROP` in `candidate-binding.js`) keep this narrow, but the fork text should state it.
- O2 disputed. It puts `reviewCtaAction`, one site's component prop name, into a shared checker. Probe R7: `wishlistAction: "wishlist-toggle"` is a false miss under O2 and passes under A's candidate. O2 also needs "non-URL string" logic that the lock's value rule already runs one line earlier in `classifyLeaf`.
- Wording for the leaf: the test is field name `action` or ending `Action`, and the value is a string with no whitespace. P4, P9 and P10 from my map give the same results under A's candidate as under O1.

## Fork lock-corrections

Q1: none.

Q2: I agree with B's fix. I confirm the defect and add one cost the merge does not list.

- Confirmed. Probe R1: data `Duljina oštrice – 25,5 cm ukupno` against a page showing `255 cm ukupno` returns MATCHED on main plus lock hunks. With the rule (keep `.` or `,` only when a digit sits on both sides, applied before other characters are dropped) it returns MISSING. Probe R2: the same value with `25,5` on the page, split across `<dt>` and `<dd>`, still matches. P1 (the Korvat breadcrumb with `25,5 cm`) still passes.
- Listed cost confirmed. Probe R3: data `14250` against page `14.250` now misses.
- Unlisted cost. Probe R4: data `Osnovano 2019. 5 godina – jamstva` against `<b>Osnovano 2019.</b><b>5 godina</b>` now misses. The page glues the sentence-ending period between two digits, and the data side has a space there. This needs a period directly followed by a digit in a new inline element. No Buffalo value has it.
- Order matters in the implementation. Remove the unflanked `.` and `,` first, then the other characters. The reverse order turns `2. 3` into `2.3`.

## Fork leaf-split

I hold one leaf. If A splits, two at most: #774 alone first, everything else second. Three has no basis, because #766, #767, #770, #771 and both corrections all sit in `classifyLeaf`, `buildParagraphs` and `wordStream`.

- Cost of even the two-leaf split: #774 D2 adds `home` on the `SECONDARY_PROSE_KEYS` line of `data-extractor.ts`, and the lock's pairing test asserts `unclassified` is empty for the status page, so #774 cannot leave that file out. The second leaf then rebases over adjacent lines in the same file and over `INDEX.md`.
- The independent check A wants is available inside one leaf: port unit first, with the two hook tests as its own proof.

## Open questions

None.
