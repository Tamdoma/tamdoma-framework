# Design Domain Principles

These principles guide all design skills (visual creation, mockups, design systems).

## Design Serves Communication
Every visual element must communicate something. Decoration without purpose is noise. Ask "What is this element saying?" and remove anything that doesn't answer clearly.

## Consistency Builds Trust
Users learn patterns. Breaking patterns breaks trust. Reuse components, maintain spacing rhythms, follow established conventions. Innovation should improve clarity, not demonstrate creativity.

## Less Is More
Every element competes for attention. Remove until removing hurts function. White space is not empty—it's breathing room. The most elegant design is the one with nothing left to take away.

## Accessibility Is Non-Negotiable
Design for humans, all of them. Contrast ratios matter. Touch targets need size. Motion can harm. What works for edge cases usually works better for everyone.

## Show, Don't Describe
A mockup beats a description. A wireframe beats a meeting. Visual artifacts communicate design intent faster and more accurately than words. Prototype early, iterate often.

## Fidelity Over Interpretation
When extracting components from a mockup or upstream HTML artifact, copy its CSS classes, structural nesting, element attributes (`id`, `class`, `data-*`), and `<style>` block definitions verbatim. Do not rearrange classes between elements, drop attributes, or simplify nesting. The upstream HTML is a specification — every class string is load-bearing. When content contains inline HTML markup (`<em class="...">`, `<span class="...">`), preserve it in the extracted data. Only text content is parameterized; structure and styling are copied. Exception: normalization rules documented in the component contracts (`contracts.md`) apply — e.g., section-edge padding hoist to `<section>` wrappers.
