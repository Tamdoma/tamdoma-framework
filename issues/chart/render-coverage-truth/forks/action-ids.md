# Action ids counted as copy (#766)

## Question

Q1. How does render coverage stop counting control action ids (`product-detail.action: shopify-cart-add`, `product-reviews.reviewCtaAction: judgeme-write-review`, local `action: formspark` literals) as visitor copy, without hiding visible labels?

### Carries

- Lock #771 D1 (forks/decision-771.md): link targets are classed by value; "Action ids that are not URLs (#766) are not covered by this rule." `Not in scope: #766`.
- Signposts 4a (fix the false check, no new acceptance path), 6a (consumers are evidence).
- Related: forks/lock-corrections.md, forks/leaf-split.md.

## Findings

- Blind maps slots/map-A.md F4, map-B.md F5, map-D.md F3; merge slots/forks-merged.md; rebuttals forks-rebuttal-B.md, forks-rebuttal-D.md; final check final-check-B.md, final-check-D.md (2026-11-20, better-than-training: inspected main a8273211f1 and scratch probes).
- Cause (B,D): `classifyLeaf` bound-entry copy default; `appendLiteralValues` walks shown literals through the same path, so an id present in both data and `shown` counts twice (B: the review binding's duplication is unverified).
- Composition is correct (B,D): `shown` means the design uses the prop; `action-check.js` `checkActionSection` accepts a shown href, action or submit prop on a CTA (B).
- Rejected: exact `action` only (A,B,D: leaves `reviewCtaAction`); global kebab value shape (B,D: Buffalo's visible `716-800-2847`); vocabulary role (B,D: `section-field-roles.test.ts` ties `field_roles` to `fields`, which drive extraction); dropping from `shown` (B,D); attribute matching (B,D).
- B's O2 (named paths `action`, `reviewCtaAction`) disputed by D probe R7: `wishlistAction: "wishlist-toggle"` false miss under O2.
- A's candidate (name gate + no whitespace) lost a one-word label (B probe `callToAction: "Buy"`, D probe R6 `"Kupi"`); the lowercase-id gate removes it (D final check: `Buy`, `Kupi`, `Dodaj u košaricu` still reported when removed; ids reached as data and shown literals).
- Final check B F1: the predicate on an unbound section's `action` returned `structure`, hiding main's `unclassified` finding; adopted: the rule sits inside the bound-entry branch.
- D limit: an uppercase id (`addToCart`) stays copy; no seed shows one.

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 1a.

In `classifyLeaf` (`render-paragraph-coverage/scripts/lib/data-extractor.ts`), after the vocabulary lookup and the lock's `LINK_VALUE_PATTERN` line, inside the bound-entry branch (entry bound), before the bound-entry copy default: a string leaf whose field name is `action` or ends in `Action` and whose whole value matches `^[a-z0-9]+([_-][a-z0-9]+)*$` is `structure`. Data leaves and shown literals both reach it. INDEX.md Copy Projection states the rule.

Reason: signpost 4a (fix the false check itself); the composition contract names `action` as a CTA's control prop (`kit/contracts.md` CTA rule) and ids have no URL shape, so the name says control and the lowercase id says not a label; one rule covers `shopify-cart-add`, `judgeme-write-review`, `formspark`, `wishlist-toggle`.

Rejected: named paths only (re-opens on each new prop name), exact `action` (leaves 300 of 600), kebab value shape alone (hides visible phone numbers), vocabulary role, composition change, attribute matching (reasons in Findings).

Binding avoidance mechanisms: the bound-entry gate keeps unbound sections' unclassified finding; fixtures: pass with ids as data leaves and shown literals and only labels visible; fail when a visible one-word label (`Buy`) under an `…Action` name is removed; fail when the label beside an action is removed; unbound section with `action` id stays unclassified.

Accepted costs: a lowercase one-token label under an `…Action` name (`buyAction: "kupi"`) is unchecked; an uppercase id (`addToCart`) stays a false miss.

Standing dissent: none (B's O2 answered by D probe R7 and the final shape; B's final check raised F1 only, adopted).
