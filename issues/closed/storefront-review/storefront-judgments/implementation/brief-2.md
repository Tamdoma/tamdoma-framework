# Brief 2 — finished-site-review.md: three storefront judgments

Worktree: /home/ivan/.akrogon/worktrees/framework/storefront-judgments-u2

## 1. Goal

Add the three storefront judgments to `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (plan D1/D2; criteria 1-3). You own only this file.

## 2. Acceptance criteria

Step 2 judgment table gains three rows, each stating the question, the evidence inputs it reads, and its valid variations beside it (the table's "checklist is open" sentence already covers appending):

- `product-first-screen` — does the product page show its price and buy action inside the first 800 CSS px of the 360x800 capture? Evidence: `first_screen.actions` (bounds, positioning), `first_screen.price_candidates` (`visible_first_screen`), the rendered 360 PNG, `consent` (first_visit vs dismissed states). Valid variations: sticky buy bar visible at load; price shown only in that bar; a "Choose options" step when the product needs a choice before Add to Cart; pre-order or sold-out states shown clearly; a taller gallery when title and price still fit. Rules: a dismissible consent banner covering the buy action is judged in its dismissed state; first-visit coverage is its own named finding; an undismissable overlay or a buy action still covered after dismissal is a defect. A `status: incomplete` group is incomplete evidence, never a pass and never a layout failure.
- `image-delivery` — is each image delivered near its rendered size the way the kit image pattern (OptimizedImage: width-sized `srcset`, accurate `sizes`, `width`/`height`, lazy below fold, priority for the likely LCP image) requires? Evidence: `images.items` (`natural_width`, `rendered_width`, `oversized_pointer`, `pointer_dimensions`, `srcset`, `sizes`, `loading`, `fetchpriority`, `dpr`, `state`, `bytes`), `image_flags` (unbounded remote URLs), the rendered PNGs. `natural_width` is density-corrected; over 2x rendered width is a pointer, never a verdict. Valid variations: a high-density rendition; a zoom or lightbox original loaded on interaction; a full-width hero with a large desktop candidate; an `object-fit: cover` crop that needs extra width. Rules: `bytes` unavailable or zero never establishes cost; a lazy image that never loaded is `unobserved`, not a failure; a missing measurement is unknown — never a pass and never a failure; an `incomplete` group is incomplete evidence.
- `card-navigation` — from `cards.items` hit evidence plus the component and composition, do the elements that stand for the card's destination navigate? Evidence: `photo_point`/`title_point` `owning_anchor` and `hit`, `other_controls` with their `owning_anchor`, `anchors_with_interactive_descendants`, `states_not_exercised`, obstruction records, the component library and composition. A dead photo or title tap, or a secondary control taken over by the overlay, is a finding. Scope: cards with a second destination are not redesigned but photo and title are reviewed where they clearly stand for the primary destination; informational cards and cart line items are out by purpose.

Step 3 producer dispatch gains three rows:
- `product-first-screen` or `image-delivery` defect on the assembled page → `dev-assemble-batch`.
- `card-navigation` defect on the assembled page → `dev-assemble-batch`; a dead destination whose link the composition never declared → `design-compose-batch`. Unbindable findings stay `operator` per the existing fallback row (no new row needed for that).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — read fully; match its table/prose style.
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — grep `EXPR_IMAGES`, `EXPR_CARDS`, `EXPR_FIRST_SCREEN`, consent block for exact field names (lines ~250-545).
- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` — the kit image pattern to name.

## 4. Change list

Only `finished-site-review.md`: three judgment-table rows + two/three producer-dispatch rows. Do not edit any other file (writer docs belong to worker 1, fixtures/capture/test to others). No frontmatter or schema changes.

## 5. Do-not

- Do not invent new producers, verdict rules or schema fields; findings stay `{route, judgment, producer, evidence, summary}`.
- Do not write "halt" wording — these are normal findings; a missing or failed capture is incomplete evidence, never a pass and never a failure.
- Do not shorten or paraphrase the locked variation lists.
- If the doc's table structure cannot hold the content cleanly, return a mismatch with the excerpt. Exception: a revised brief authorizing restructuring.

Restated: one file, locked lists verbatim, incomplete ≠ pass/fail, no new machinery.

## 6. Ordered steps

1. Add the three table rows with evidence inputs and variations (criteria above). Wording must contain, verifiable by grep: `product-first-screen`, `image-delivery`, `card-navigation`, `dismissed`, `incomplete evidence`, `pointer`, `unobserved`, and either `second destination` or `secondary control`.
2. Add producer-dispatch rows so each judgment name appears within ~200 chars of `dev-assemble-batch` in the table (e.g. rows keyed by judgment name).
3. Grep-check the markers; commit only this file.

Advisory size: 1 file, under 8 turns.

## 7. Commands

No targeted test command for this unit. A runs criterion proof separately.

## 8. Done-when, evidence, report

Table + dispatch rows added, markers present, committed; report commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
