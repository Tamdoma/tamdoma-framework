# Brief 1 — Writer docs: first-screen outcome and card rule

Worktree: /home/ivan/.akrogon/worktrees/framework/storefront-judgments-u1

## 1. Goal

Reword the writer-facing docs so they state the same outcomes the new finished-site-review judgments check (plan D1/D2 outcome text, criterion 4). Files owned by this unit and no other worker: `.claude/skills/arch-create-ia/libraries/product-page-guide.md`, `.claude/skills/design-create-components/subroutines/build/component-construction.md`, `.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/dev-build-astro/libraries/islands-patterns.md`.

## 2. Acceptance criteria

- product-page-guide states the first-screen outcome: the price and a way to buy are visible in the first phone screen (the review measures the first 800 CSS px of a 360x800 capture), with the valid variations listed: a sticky buy bar visible at load; price shown only in that bar; a "Choose options" step when the product needs a choice before Add to Cart; pre-order or sold-out states shown clearly; a taller gallery when title and price still fit. It states: never shorten titles, hide required options or hide the consent banner to fit; a dismissible consent banner covering the buy action is judged in its dismissed state, first-visit coverage is its own finding, and an undismissable overlay or a buy action still covered after dismissal is a defect. Reword the current §3 Price "Always visible" row and §5 Add-to-Cart "Above the fold on desktop, sticky on mobile" row to this outcome; keep the doc's table style.
- component-construction gains a card-navigation rule section stating: a card with one destination has one native link with a concise name (the card's title); its photo, title and plain surface reach it; photo and title get no links of their own; a visible CTA is plain text styled as an affordance; nothing interactive sits inside an anchor; the link is reachable at rest with no hover and keeps a visible focus ring. Taught default: the title link stretched over the card with Tailwind utilities (`relative` on the card, `after:absolute after:inset-0` on the link) — the Tailwind rule bars an empty-content scoped `::after`. Valid variations stated beside it: a whole-card anchor when nothing interactive sits inside and the link name stays concise; for a card with a second control (Add to Cart, wishlist, swatch) a photo-and-title anchor region with the control as sibling, or the stretched link with the control raised above it, either passing when both actions stay independent; selectable description text outside the navigation surface; a selectable description never justifies a dead destination photo. Cards with a second destination are not redesigned; informational cards and cart line items are out by purpose.
- kit/contracts.md gains exactly one pointer line to the card rule in component-construction.md.
- islands-patterns.md ProductCard example (the `---` astro block around line 129) gains a link: wrap the `h3` product name in `<a href={product.url}>` (add `product.url` to the example shape if needed) — the taught default is the stretched title link; keep the AddToCart island as a sibling control.
- A doc test asserts these markers: guide matches `/first.{0,20}screen/i` and `/sticky/i`; construction matches `stretched`, `inset-0`, `/whole.card/`; contracts matches `component-construction`; the islands ProductCard code block contains `<a `.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The four target files (read each fully before editing).
- `.claude/skills/design-create-components/libraries/tailwind-rule.md` (allowed `<style>` list — the reason the stretched link uses utilities).
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` Step 2 table (the review wording to mirror).

## 4. Change list

Only the four owned files above. Do not edit finished-site-review.md (worker 2), fixtures (workers 3-4), capture.ts or tests.

## 5. Do-not

- Do not edit tests, fixtures, recordings, or any file outside the four owned paths; they belong to other units.
- Do not add new files, schema fields or frontmatter; prose/table edits only.
- Do not weaken the variation lists — they are locked design bindings; copy them faithfully.
- If any file's structure makes these edits impossible without restructuring, return a mismatch with the file excerpt instead of redesigning the doc. Exception: a revised brief authorizing it.

Restated: owned paths only, prose only, variations verbatim, structural redesign is a mismatch.

## 6. Ordered steps

1. product-page-guide.md: rewrite §3 Price visibility row + §5 CTA visibility row to the first-screen outcome; add the valid-variation list beside them (keep table/section style). Criteria: guide markers above.
2. component-construction.md: add the card rule section under a fitting step (Step 2 component-building area) or a new `## Card navigation rule` section, matching doc style.
3. contracts.md: one pointer line near the coverage/section rules that name component rules (e.g. under "Content Shape Coverage Contract" or wherever pointer lines live).
4. islands-patterns.md: edit the ProductCard block: `<h3><a href={product.url}>{product.name}</a></h3>`, add `product.url` where the example's data shape needs it, and a one-line comment naming the rule (stretched title link, sibling AddToCart).

Advisory size: 4 files, under 16 turns.

## 7. Commands

No targeted test command for this unit (doc-only). A runs criterion proof separately.

## 8. Done-when, evidence, report

All four files edited; markers above present (verify with grep). Commit only these files in your worktree and report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
