# Design Domain Principles

These principles guide all design skills (visual creation, mockups, design systems).

## Accessibility Is Non-Negotiable
Design for humans, all of them. Contrast ratios matter. Touch targets need size. Motion can harm. What works for edge cases usually works better for everyone.

## Brand Fidelity
The design system is the source of truth. Use its tokens, colors, and recorded client fonts. Do not substitute defaults for brand decisions already made.

## Readable Content
Text exists to be read. Keep contrast sufficient, line lengths comfortable, and hierarchy clear. If content is hard to read, the design failed.

## Working Interactions
Every interactive element must work. Links navigate, buttons respond, hover and focus states are visible, and motion respects reduced-motion settings.

The five pass-1 rules `side-tab`, `gradient-text`, `ai-color-palette`, `overused-font`, and `gray-on-color` are advisory: avoid these patterns, but they do not block.

## Fidelity Over Interpretation
When extracting components from a mockup or upstream HTML artifact, copy its CSS classes, structural nesting, element attributes (`id`, `class`, `data-*`), and `<style>` block definitions verbatim. Do not rearrange classes between elements, drop attributes, or simplify nesting. The upstream HTML is a specification — every class string is load-bearing. When content contains inline HTML markup (`<em class="...">`, `<span class="...">`), preserve it in the extracted data. Only text content is parameterized; structure and styling are copied. Exception: normalization rules documented in the component contracts (`contracts.md`) apply — e.g., section-edge padding hoist to `<section>` wrappers.
