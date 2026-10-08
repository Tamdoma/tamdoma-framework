# Variant 02: find-us-first

A walk-in-first homepage. The visitor's first question is "can I get there and is it open", so the address and hours lead and the story follows. Heavy system type, no decoration.

## Structure

Section order (`section_ids`): `header`, `hero`, `find-us`, `counter`, `first-batch`, `wholesale`, `footer`.

- `hero`: a two-row block. Row one is the bakery name as the H1 and the opening sentence. Row two is a full-width band holding the order-online button beside the open-seven-days line.
- `find-us`: Mill Street beside the library, open seven days until the bread sells out, as a bold address block on a dark band.
- `counter`: day-of breads, rotating cake, pantry goods, set as a plain ruled list with one line per item group.
- `first-batch`: the ovens-from-five sentence as a short quiet paragraph.
- `wholesale`: the two o'clock cutoff, closing the page for the trade audience.

Layouts to avoid: full-bleed photo hero, centred single-column landing page, card grids, sticky side navigation.

## Type

System only. Heading and body use the token `system-ui` family, headings at weight 800 with tight leading, hero H1 around clamp(3rem, 9vw, 7rem). Address block set at 2rem and bold. Body 1.0625rem at 1.6. Mono (`ui-monospace`) for the hours line only. Scale is large and flat: three sizes, no in-between.

## Colour

Higher contrast than the other variants. `surface.base` page, one full-width band in `neutral.900` with `typography.inverse` text for `find-us`, `surface.card` for the counter list, `border.default` rules between list rows. Brand primary (`primary.500` on dark, `primary.600` on light) is used for the order-online button and nothing else. Check AA on both the dark band and the light sections.

## Imagery

No project photos were supplied and no stock images are allowed. Use `assets/logo.svg` in the header and footer. No other imagery: the type and the dark band carry the page. No gradients.

## Motion

What moves: only interactive feedback. The order-online button lifts a few pixels on hover and presses down on active, links underline on hover, and the mobile menu slides open. Why: an unfussy bakery page needs nothing to move on its own. Driver: pointer and keyboard state, in CSS transitions with no JavaScript beyond the menu toggle. Distinct from the others: nothing animates on load or scroll. Respect `prefers-reduced-motion: reduce` by removing the transforms.

## Fonts

Client fonts: none supplied (`client_fonts.fonts` is empty). Licensed local files: none. Hosted kits: none. Fonts available to this variant: `google` and `system` only. This variant uses only the system families from the tokens (`system-ui`, `ui-monospace`) and loads nothing from Google. Declare both in the `font-delivery` note.

## Avoids

`side-tab` accent borders, `gradient-text`, `ai-color-palette`, `overused-font` (system stack only, no named web font), `gray-on-color` (no grey text on the dark band, use `typography.inverse`). Observed repeats to avoid: hero with scrolling marquee, rounded pill badges, emoji bullets.

## Hard requirements

- `req-1`: Keep the order-online CTA visible.

For this variant: the CTA is in the header and in the hero band. On mobile a fixed bottom bar holds the "Order online" button at full width with a 48px height, and the page leaves room at the bottom so it never covers content. The bar is plain fixed positioning, not a scroll lock or overlay. No order URL was supplied, so the button links to the in-page `#find-us` section until the client's ordering link exists. The label "Order online" is the only copy not taken from the content file.

## Industry frame

Bakery visitors want to know quickly whether they can visit, what is available, when to order and whether the place is real and active. Tone is warm and plain. A real address and open hours are the strongest trust signals for a walk-in bakery, and stale or buried hours are the most common failure. One primary action, order online. Agency or portfolio-style experimental layouts do not fit. Here the frame is applied by putting location and hours directly after the hero.
