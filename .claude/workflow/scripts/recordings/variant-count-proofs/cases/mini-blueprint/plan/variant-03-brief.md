# Variant 03: wholesale-aware

Direction: a calm, type-led page that serves two audiences, walk-in customers and office or cafe buyers, without a busy layout.

## Structure
Section order (page order): header, hero, wholesale, counter, ovens, visit, footer.
Hero is a short type-only intro: the name and the first sentence. Wholesale comes right after because its 2pm cutoff is the one time-sensitive fact. A slim order bar pinned to the bottom edge on mobile carries "Order online" so the CTA stays visible while reading.
Avoid: counter-first and find-us-first orders, split heroes, image mosaics.

## Type
Heading in the system stack at light weight, very large on desktop, one line of the name only. Body at 18px with generous 1.7 line height. Labels use small caps with modest letter spacing. No monospace.

## Colour
Surface base with card bands for wholesale and visit. Primary 600 for the order bar fill and links, typography inverse on it. Border subtle hairlines divide sections. Semantic warning may mark the 2pm cutoff note as a small badge, with text not colour alone.

## Imagery
No photography required. A single simple line mark or the bakery name acts as the visual anchor. If project media exists, one image appears in the counter section only.

## Motion
What moves: the bottom order bar slides up when the hero leaves the viewport and slides away at the footer. Why: keeps the CTA visible without a permanent bar covering the hero. Driver: IntersectionObserver with a CSS class toggle. Distinct: the only variant with scroll-triggered behaviour. With JS off or reduced motion the bar is simply always shown, static, no slide.

## Fonts
No client fonts supplied. No licensed local files or hosted kits available. Use `system-ui` from the tokens, or a Google family declared in the font delivery note.

## Avoids
side-tab, gradient-text, ai-color-palette, overused-font, gray-on-color. Dark editorial treatments.

## Hard requirements
- req-1: Keep the order-online CTA visible.
Here the CTA is in the header and in the pinned order bar.

## Industry frame
Bakery visitors expect easy ordering and clear business information. This bakery also takes wholesale orders, so a section for office and cafe buyers fits. Layouts that do not fit: agency or portfolio-style experimental layouts.

## Content
Use the homepage copy verbatim from `.spec/workspaces/vcb/deliverables/writing/pages/vcb/homepage.md`. The "Order online" label is the only copy not taken from the file.
