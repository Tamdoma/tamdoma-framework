# Seeded Framework Issue

## User Intent Snapshot

A consumer project ran the full blueprint including `design-create-design-system` to produce token palette, type scale, spacing scale, and component composition rules. The expectation was that the design system would also specify a motion utility tier — entry transitions, hover-interaction transitions, reduced-motion behavior — at the same authority level as color and typography.

## Observed Symptom

The design system shipped tokens for color, type, spacing, and shadow. Motion was absent. Components had ad-hoc `transition` and `hover` utilities scattered throughout, but no canonical reveal-on-scroll utility, no shared easing constants, no documented stagger pattern, and no enforced `prefers-reduced-motion` handling. The result: each project that wants subtle premium animations has to rebuild the same observer + CSS scaffolding from scratch, and the motion choices that result are inconsistent project-to-project.

## Expected Behavior

A design system that takes "premium" as a design goal must specify motion the same way it specifies color and typography. The framework should ship a canonical reveal utility (IntersectionObserver + CSS), a documented easing palette, a stagger convention, and a reduced-motion contract. Components should consume these as named utilities, not invent them locally.

## Violated Framework Intent

`design-create-design-system` claims to be the canonical authority for visual style. Motion is a visual-style concern. Omitting it from the design system leaves every component generator and every page-template generator free to invent its own motion (or none at all). The result is inconsistency where the framework was supposed to provide consistency.

## Why This Is Framework-Owned

Motion utilities, like color tokens, are infrastructure. Once-and-done in the framework benefits every consumer. Project-by-project rebuilds produce divergence and waste.

## Broken Systemic Contract

The contract that "design-create-design-system specifies every visual choice the components will need" is not honored for motion. Motion is treated as out-of-scope by omission, even though motion is part of premium visual style.

## Scope Of The Framework Problem

- Extend the design-system output with a motion tier: easing curves, duration scale, transform vocabulary (translateY distance, scale range), stagger interval, and reduced-motion fallback rules.
- Ship a canonical reveal-observer component or utility in the framework that any blueprint can mount in its base layout.
- Document a `data-reveal` / `data-reveal-stagger` attribute convention so components can opt in without each project re-deriving the API.
- Add `prefers-reduced-motion: reduce` enforcement at the utility level, not at the component level.

## Recommended Direction

1. Define motion tokens at the same authority level as color and type tokens.
2. Ship a canonical IntersectionObserver-based reveal utility as a framework primitive.
3. Document the `data-reveal` attribute convention in the framework reference index.
4. Have `design-create-components` emit reveal attributes on appropriate section blocks by default.
5. Specify reduced-motion behavior once at the framework level; components inherit it automatically.

## Acceptance Criteria

- A project run through the full blueprint produces a site with consistent, design-system-compliant motion out of the box.
- `prefers-reduced-motion: reduce` is honored without any per-component code.
- Removing the framework's motion primitive disables all motion without breaking any layout.
- A consumer reviewing the framework reference index can find the motion tier alongside color and typography.

## Constraints And Exclusions

- This issue does not propose adding a heavyweight animation library (GSAP, framer-motion). Native CSS transitions + IntersectionObserver are sufficient.
- It does not propose scroll-jacking, parallax, or any motion technique that interferes with the user's scroll.
- It does not propose adding motion to every section by default — only making the motion vocabulary available so component generators and operators can opt in consistently.

## Sanitized Evidence Summary

In one consumer project, adding subtle scroll-reveal animations meant writing ~50 lines of CSS + ~25 lines of inline JS plus sprinkling `data-reveal` / `data-reveal-stagger` attributes across 14 component templates. The motion vocabulary chosen (16px translateY, 700ms ease-out-quint, 80ms stagger, motion-safe-only hero drift) was reasonable, but it was a per-project design decision. Codifying it once at the framework level would have produced more consistency across projects and removed roughly a phase of work from every consumer that wants premium motion.
