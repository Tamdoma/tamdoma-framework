# Variant 02: find-us-first

Direction: a practical, neighbourhood-shop page. Where and when come before the bread story, because a local visitor decides to walk over.

## Structure
Section order (page order): header, hero, visit, counter, wholesale, ovens, footer.
Hero is a two-column split: headline and copy on the left, a bordered "Order online" panel on the right. Visit sits second with address line and the open-until-sold-out line. Ovens (the five in the morning story) closes the page as the sign-off.
Avoid: the counter-first order, full-width marquee strips, testimonial carousels.

## Type
Heading and body in the system stack. Headings medium weight, sentence case, moderate size. Large numerals for the 5am and 2pm times, set at display size as the type feature. Body 17px, comfortable 65ch measure.

## Colour
Surface elevated and base as the page, with border default rules between sections instead of colour banding. Primary 500 is the Order online panel fill with inverse text (checked for AA contrast, otherwise use primary 600). Neutral 900 for headings. Semantic colours are not used. No second accent.

## Imagery
Minimal imagery. A single wide photo of the shop front in the visit section where project media exists, otherwise none. No decorative illustration.

## Motion
What moves: the Order online panel lifts 2px with a shadow change on hover and focus. Why: shows the CTA is the main action. Driver: CSS transitions only. Distinct: no load or scroll animation at all, only interaction feedback. Reduced motion removes the lift.

## Fonts
No client fonts supplied. No licensed local files or hosted kits available. Use `system-ui` from the tokens, or a Google family declared in the font delivery note.

## Avoids
side-tab, gradient-text, ai-color-palette, overused-font, gray-on-color. Dark editorial treatments.

## Hard requirements
- req-1: Keep the order-online CTA visible.
Here the CTA is the right half of the hero and a persistent header button.

## Industry frame
Bakery visitors expect hours and location to be easy to find and a short navigation. Layouts that do not fit: agency or portfolio-style experimental layouts. Warm and unfussy here means plain structure and plain wording.

## Content
Use the homepage copy verbatim from `.spec/workspaces/vcb/deliverables/writing/pages/vcb/homepage.md`. The "Order online" label is the only copy not taken from the file.
