# Leaf review D: render-coverage-shapes

Slot D, 2026-11-20. Disagreements only. I built the draft's rules exactly as written in a full scratch copy of main (`a8273211f1`) and ran them. No repo file was edited.

What I ran against the draft's rules, so the rest of the draft stands as checked:

- Fixture runner: 19 of 19 pass (main's 16 plus Buffalo's 3 scenarios).
- `page-map-data-pairing.test.ts` 7 pass, `approved-render-coverage.test.ts` 1 pass, `writer-proof.test.ts` 16 pass, `composition-spine.test.ts` 110 pass. All with 0 fail.
- Every behavior in criteria 1 to 6 was observed in a probe, including the bound-entry gate (an `action` id in an unbound section is reported unclassified) and the floor case (`Price – 1234,56` misses, `Prices – 1234,56` matches).
- Buffalo's built site: pass on 134 routes, 0 missing of 14143 paragraphs, 0 unclassified.

## D1. Leaf name differs between the design and the handoff

- Evidence: `design.md`, section Leaf split, says "one leaf `render-coverage-truth` in issue `render-coverage-truth`". The folder, `ISSUE.md` and `state.yaml` say `render-coverage-shapes`.
- Rewrite, in `forks/leaf-split.md` and its quote in `design.md`: "1a, one leaf `render-coverage-shapes` in issue `render-coverage-truth`".

## D2. Criteria 2 and 6 ask for more than the owned proof can show

- Evidence: `scripts/verify-fixtures.ts`, `ExpectedFixture` and the comparison in `runFixtureBody`. `expected.json` can state `status`, `halt_code`, `failed_routes`, `checked_routes`, `missing_counts` (per route), `skipped_files`, `skipped_paragraphs` and `unclassified` (one total for the report). It cannot state which paragraph is missing. `verify-fixtures.ts` is not an owned surface.
- Rewrite criterion 2, last clause: "the same page with one of its paragraphs removed from the HTML fails that route with a missing count of 1".
- Rewrite criterion 6, last clause: "the same value with one short part (`Od 49 €`) removed from the page fails that route with a missing count of 1".
- Rewrite the second "Open for the plan" item in `design.md` to a fact: "Fixtures use the runner's existing `expected.json` keys `missing_counts` (per route) and `unclassified` (report total). `verify-fixtures.ts` is not changed."

## D3. The eligibility word count should not be left open

- Evidence: the lock's code in the Buffalo copy, `coverage-core.ts` `matchParagraph`, counts whitespace tokens of `paragraph.normalized` that hold a letter or digit. Every result above and both Buffalo site runs used that count. A different count changes which values reach the fallback, and no recorded correction covers that.
- Rewrite the first "Open for the plan" item to a decision in Leaf architecture: "the 2-word test counts whitespace-separated tokens of the normalized text that hold a letter or digit, as in the lock's code".

## D4. "Split across adjacent elements" is true only for inline elements

- Evidence, probes on the draft's rules. `<b>25</b><b>,5</b>` and `<span>25,</span><span>5</span>` match. `<td>25</td><td>,5 cm ukupno</td>` misses, which is the draft's own accepted cost.
- Rewrite in `design.md`, Lock corrections, Binding avoidance mechanisms: "pass: `25,5` split across adjacent inline elements with no whitespace between them".
