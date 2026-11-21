# Final-shape check D

Slot D, 2026-11-20. I built the shape exactly as written on main plus lock hunks in the session scratchpad and ran it. No repo file was edited.

Verdict: agree, with one defect in the Q1 wording.

## Defect: Q1 must strip HTML comments before the split

- The shape says "split each typed value at blank lines (after CRLF normalize)". It does not say where comment stripping sits. On main, `toTypedParagraph` in `data-extractor.ts` calls `stripHtmlComments` on the whole value. If the split runs first, it runs before that call.
- Probe G1: typed value `para one`, blank line, a comment holding a blank line (`<!-- note line one`, blank line, `note line two -->`), blank line, `para two`. Page shows both paragraphs.
  - Lock hunks only: pass.
  - Shape with the split first: fail, 2 false misses (`<!-- writer note first line` and `writer note second line -->`).
  - Shape with `stripHtmlComments` applied to the value before the split: pass. 19 of 19 fixtures and Buffalo's site (0 missing of 14143) are unchanged.
- A one-line comment is not affected (probe G2 passes either way).
- No Buffalo typed value holds a comment, so this is a rule-order fix, not a site fix.
- Fix to the shape text: "strip HTML comments, normalize CRLF, then split at blank lines". Add the G1 value to the pass fixture.

## Confirmed as written

Action ids, the [changed] value test `^[a-z0-9]+([_-][a-z0-9]+)*$` returning `structure`:

- Reached: `shopify-cart-add`, `judgeme-write-review`, `wishlist-toggle`, `formspark`, as data leaves and as shown literals. Pass, 0 unclassified.
- Still reported when removed from the page: `callToAction` with `Buy`, `Kupi` and `Dodaj u košaricu`, and a label beside an action.
- Stated cost confirmed: `buyAction: "kupi"` removed is not reported.
- A URL under `action` still classifies as link by the lock's rule.
- One limit the shape does not list: an id with an uppercase letter (`addToCart`) stays copy and is a false miss. No seed shows one. No change asked.

Q1: a removed short part (`Od 49 €`) fails. The two-place value passes.

Q2: `25,5 cm` against `255 cm` fails. The Korvat breadcrumb with `25,5 cm` passes. Both accepted costs behave as stated.

Whole shape: 19 of 19 fixtures pass. Buffalo's built site passes on 134 routes with 0 missing of 14143 paragraphs and 0 unclassified. My 18 earlier Korvat-shape probes give the same results as before.

## Evidence for the invented-copy line

Buffalo's `pass-word-stream-match` and `fail-word-stream-drop` hold a real client review. The sentence "Timothy did a great job again, thank you." is in both fixtures' `home.json` and `index.html`, and the same review text sits in Buffalo's `website/src/data` and `.spec/shared`. So those two fixtures cannot be copied as files. `pass-render-shape-normalization` has no hit for that name. I did not check it for other real text.
