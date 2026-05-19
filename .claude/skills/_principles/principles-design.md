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

## Avoid AI-slop at design time
Compose under `impeccable-design-contract` while designing, not as a post-hoc cleanup pass. Pass-1 hard-fail rules (`side-tab`, `gradient-text`, `ai-color-palette`, `overused-font`, `pure-black-white`, `gray-on-color`) are absolute unless the workspace carries a per-occurrence written exception.

Pass-1 density-capped rules (`nested-cards`, `monotonous-spacing`, `everything-centered`, `icon-tile-stack`) are calibration signals while their threshold state is `requires-calibration`. They should shape choices before final audit, but they do not block until calibrated. Pass-2 advisory rules (`color-theory`, `typography-laws`, `layout-rhythm`, `motion-restraint`, `surface-confirmation`, `persona-red-flags`, `hero-eyebrow-chip`, `repeated-section-kickers`) remain HALT-mode future checks until structured-output enforcement exists.

Design order is contracts first, brand direction underneath. Brand direction can justify a local exception only when the exception is written in `.spec/workspaces/<name>/impeccable-exceptions.md`; it cannot silently override pass-1 hard-fail rules.

## Fidelity Over Interpretation
When extracting components from a mockup or upstream HTML artifact, copy its CSS classes, structural nesting, element attributes (`id`, `class`, `data-*`), and `<style>` block definitions verbatim. Do not rearrange classes between elements, drop attributes, or simplify nesting. The upstream HTML is a specification — every class string is load-bearing. When content contains inline HTML markup (`<em class="...">`, `<span class="...">`), preserve it in the extracted data. Only text content is parameterized; structure and styling are copied. Exception: normalization rules documented in the component contracts (`contracts.md`) apply — e.g., section-edge padding hoist to `<section>` wrappers.
