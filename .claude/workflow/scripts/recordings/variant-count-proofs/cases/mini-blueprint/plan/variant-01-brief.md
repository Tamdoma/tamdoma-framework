# Variant 01: counter-first

Direction: warm, unfussy bakery counter. The page opens on the bread and the order button, then walks toward the shop door.

## Structure
Section order (page order): header, hero, counter, ovens, wholesale, visit, footer.
Hero holds the Sunrise Bakehouse headline, the opening sentence, and a filled "Order online" button. The counter section follows straight away because visitors come for the bread. Visit closes the page before the footer.
Avoid: centered hero over a full-bleed dark photo, three-icon feature rows, card grids with identical rounded tiles.

## Type
System UI stack from the tokens for body. Headings are the same stack at heavy weight with tight tracking, large and left aligned. One scale step ratio about 1.25, body 18px. No monospace accents.

## Colour
Surface base and card (stone) carry most of the page, alternating bands. Primary 600 is used only for the Order online button, links, and focus ring. Primary 500 for hover states. Text uses typography primary and secondary on light surfaces. Semantic colours are not used.

## Imagery
Photo-led where project media exists, otherwise flat warm surface blocks with the section heading. No stock imagery. Bread photos sit in a 4:3 frame beside the counter copy. Rounded corners 8px.

## Motion
What moves: the hero headline and button rise 12px and fade in once on load. Why: gives a first-batch-out-of-the-oven feel without delaying the CTA. Driver: native CSS animation with an `@supports` guard, content visible by default. Distinct from other variants: it is the only one that animates on load. Reduced motion removes it.

## Fonts
No client fonts supplied (`client_fonts.fonts` is empty). No licensed local files and no hosted kits are available. Roles are left to the variant: use `system-ui` and `ui-monospace` from the tokens, or a Google family declared in the font delivery note.

## Avoids
side-tab, gradient-text, ai-color-palette (keep the primary purple to small accents, never purple-to-blue gradients), overused-font, gray-on-color. Dark editorial treatments. Repeats observed across this job: none.

## Hard requirements
- req-1: Keep the order-online CTA visible.
Here the Order online button sits in the header and the hero, and the header stays pinned on scroll.

## Industry frame
Bakery visitors expect clear products, an easy order path, visible hours and location, and a short navigation. Layouts that do not fit: agency or portfolio-style experimental layouts, dark editorial showcase pages. Warm and unfussy reads as the shop itself.

## Content
Use the homepage copy verbatim from `.spec/workspaces/vcb/deliverables/writing/pages/vcb/homepage.md`. The "Order online" label is the client direction wording and is the only copy not taken from the file.
