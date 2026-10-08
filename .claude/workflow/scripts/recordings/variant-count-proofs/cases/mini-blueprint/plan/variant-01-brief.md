# Variant 01: first-batch

A homepage that follows the bakery's day, top to bottom: ovens at five, counter stocked, wholesale cutoff, then the door. Warm, plain, one column of calm.

## Structure

Section order (`section_ids`): `header`, `hero`, `first-batch`, `counter`, `wholesale`, `find-us`, `footer`.

- `hero`: bakery name as the H1, the opening sentence about sourdough, croissants and seasonal pastries, and the order-online button directly under it.
- `first-batch`: the ovens-from-five sentence, set as a large pull statement with a "5:00" time marker.
- `counter`: day-of breads, rotating cake, pantry goods.
- `wholesale`: the two o'clock cutoff for next-day delivery to offices and cafes.
- `find-us`: Mill Street beside the library, open seven days until the bread sells out.

Layouts to avoid: split hero with a photo on the right, three-up icon card rows, alternating zig-zag image/text rows.

## Type

Heading: Fraunces (Google Fonts), weights 600 and 700, soft optical size. Body: the token body family (`system-ui`). Large scale contrast: hero H1 around 4.5rem on desktop, section statements around 2.25rem, body 1.125rem at 1.65 line height. Line length capped near 62ch. The "5:00" marker uses the token mono family.

## Colour

Light, warm, built from the surface and typography tokens: `surface.base` for the page, `surface.card` and `surface.elevated` for banding between sections, `typography.primary` and `typography.secondary` for text, `border.default` for hairlines. Brand primary (`primary.600`) is used only for the order-online button, links and the focus ring, so the call to action is the one coloured thing on screen. Check AA contrast for every pairing.

## Imagery

No project photos were supplied and none are to be sourced from stock sites. Use the supplied logo from `assets/logo.svg` in the header and footer, and one simple inline SVG sun-over-horizon line drawing in the hero, drawn with token colours. No gradients.

## Motion

What moves: a thin progress line down the left edge of the page and the "5:00" marker, which advances as the reader scrolls through the day. Why: it ties the page order to the bakery's morning. Driver: scroll position, using CSS scroll-driven animation (`animation-timeline`) where supported and a small inline scroll listener otherwise. Distinct from the others: scroll-linked and continuous, not triggered reveals. All content is visible with JS off and under `prefers-reduced-motion: reduce`, where the line is simply static. Do not load an animation engine.

## Fonts

Client fonts: none supplied (`client_fonts.fonts` is empty). Licensed local files: none. Hosted kits: none. Fonts available to this variant: `google` and `system` only. Fixed token families are `system-ui` (heading and body) and `ui-monospace` (mono). This variant picks Fraunces for headings from Google Fonts. Declare every family in the `font-delivery` note.

## Avoids

`side-tab` stripes on cards, `gradient-text`, `ai-color-palette` (no violet-on-white hero wash), `overused-font` (no Inter, Roboto, Poppins), `gray-on-color`. Observed repeats to avoid: centred hero over a blurred stock photo, three feature cards, testimonial carousel.

## Hard requirements

- `req-1`: Keep the order-online CTA visible.

For this variant: an "Order online" button sits in the header on every viewport and again in the hero. On mobile the header button stays in view without opening the menu. No order URL was supplied, so the button links to the in-page `#find-us` section until the client's ordering link exists. The label "Order online" is the only copy not taken from the content file.

## Industry frame

Bakery visitors want to know quickly whether they can visit, what is available, when to order and whether the place is real and active. Tone is warm and plain. Trust comes from a real address, real hours and wholesale cutoff times shown plainly. One primary action, order online, supported by visit details. Experimental agency or portfolio layouts do not fit. Here the frame shows up as a day-ordered page where the cutoff time and the address are never more than a scroll away.
