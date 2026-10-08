# Variant 03: counter-and-trade

A page with two clear doors: the person buying bread today and the office or cafe buying for tomorrow. Compact, two-column where it helps, banded in warm neutrals.

## Structure

Section order (`section_ids`): `header`, `hero`, `counter`, `wholesale`, `first-batch`, `find-us`, `footer`.

- `hero`: left column holds the bakery name as the H1 and the opening sentence. Right column holds a stacked "At the counter" and "For offices and cafes" pair of entry links that jump to the sections below, with the order-online button above them.
- `counter`: day-of breads, rotating cake, pantry goods, laid out as three equal text columns on desktop.
- `wholesale`: the two o'clock cutoff for next-day delivery, as a wide band with the time "2:00" set large in mono.
- `first-batch`: the ovens-from-five sentence as a short story strip.
- `find-us`: Mill Street beside the library, open seven days until the bread sells out, with the footer directly beneath.

Layouts to avoid: centred hero over a photo, vertical timeline, address-first lead, long single-column scroll with equal-weight sections.

## Type

Heading: Bricolage Grotesque (Google Fonts), weights 600 and 800, tight tracking at large sizes. Body: the token body family (`system-ui`). Medium scale: hero H1 around 3.5rem, section headings 1.75rem, body 1rem at 1.6. The "2:00" cutoff uses the token mono family at 5rem. Small caps are not used.

## Colour

Banded neutrals. `surface.base`, `surface.card` and `surface.elevated` alternate by section, with `border.default` at band edges. `wholesale` is the one inverted band, using `neutral.900` with `typography.inverse`. Brand primary (`primary.600`) is used for the order-online button and for the two hero entry links. Check AA for each band.

## Imagery

No project photos were supplied and no stock images are allowed. Use `assets/logo.svg` in the header and footer. Add a repeating inline SVG crumb or grain pattern in `border.subtle` as texture on the `counter` band only, drawn with token colours. No gradients.

## Motion

What moves: the three counter columns and the wholesale "2:00" figure ease up by 12px and fade in once as they enter the viewport. Why: it marks the move from the buyer's door to the trade door without hiding anything. Driver: IntersectionObserver, adding a class only after JS runs, one-shot per element. Distinct from the others: triggered one-time reveals, not continuous scroll or pointer-only. Content stays visible with JS off and under `prefers-reduced-motion: reduce`. Do not load an animation engine.

## Fonts

Client fonts: none supplied (`client_fonts.fonts` is empty). Licensed local files: none. Hosted kits: none. Fonts available to this variant: `google` and `system` only. This variant picks Bricolage Grotesque for headings from Google Fonts. Declare every family in the `font-delivery` note.

## Avoids

`side-tab` stripes, `gradient-text`, `ai-color-palette` (do not tint every surface violet), `overused-font` (no Inter, Roboto, Poppins), `gray-on-color`. Observed repeats to avoid: floating glass cards, infinite carousels, oversized rounded corners on every block.

## Hard requirements

- `req-1`: Keep the order-online CTA visible.

For this variant: the "Order online" button is in the header and at the top of the hero's right column. On mobile it also appears as a floating pill fixed to the bottom right, kept clear of the page content and never covering the footer links. No order URL was supplied, so the button links to the in-page `#find-us` section until the client's ordering link exists. The label "Order online" and the two hero entry link labels are the only copy not taken from the content file.

## Industry frame

Bakery visitors want to know quickly whether they can visit, what is available, when to order and whether the place is real and active. Tone is warm and plain. This bakery also serves offices and cafes, so a trade path with a visible cutoff time sits alongside the retail path. One primary action, order online, with visit details and the cutoff supporting it. Agency or portfolio-style experimental layouts do not fit. Here the frame is applied by giving the retail and trade audiences separate, equally findable entries.
