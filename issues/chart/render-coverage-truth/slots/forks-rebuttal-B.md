**Settled items.** My agreement on #771 D3 includes the decimal correction below. Port the three Buffalo fixture scenarios with invented review copy. The word-stream pass and fail fixtures contain a review and a personal name, and signpost 5a excludes real review text from fixtures.

**Action IDs.** Keep O2 scoped to direct props of a bound section, after explicit vocabulary and URL roles. A Bun probe of A’s candidate excluded `callToAction: "Buy"` while checking `callToAction: "Buy today"`. Deleting the one-word button label would therefore pass. O2 handles all three evidenced IDs, including `action: "formspark"`, without that loss. Add a negative fixture with visible `Buy` removed.

The duplicate count also needs qualification. In `data-extractor.ts`, `walkNode` and `appendLiteralValues` both emit the ID **when both inputs contain it**. #766 confirms both inputs for the product-detail action and explicitly leaves the review binding unverified. Also, `action-check.js#checkActionSection` accepts a shown href, action or submit prop on a declared CTA. It does not require the exact `action` key in every binding.

**Lock corrections.** None.

**Leaf split.** None. My pick remains one leaf.

**Open questions.** None.
