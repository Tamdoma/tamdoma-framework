# Seeded Framework Issue

## User Intent Snapshot

A consumer project for a local business needed two common section patterns: a "client work gallery" surface that shows real photographic content from real jobs, and a "service-area grid" surface that links every page to every geo route the business covers. Both surfaces are nearly universal for local-business websites — any plumber, cleaner, contractor, landscaper, or HVAC company benefits from both. The expectation was that the framework's component library shipped canonical implementations.

## Observed Symptom

Neither component existed in the canonical component set. The project had to design + implement both from scratch:

- A gallery section component (eyebrow + headline + subhead + responsive photo grid + a 2x2 featured-tile pattern + hover overlay + lazy loading + accessibility).
- A service-area grid section component (per-county card + filtered city list + page-type-aware URL transform so e.g. "office cleaning" routes link to office-cleaning geo pages while general routes link to commercial-cleaning geo pages + bottom CTA).

Each was approximately 70-120 lines of Astro + Tailwind plus writer copy across 6+ page-type variants.

## Expected Behavior

`design-create-components` should ship canonical implementations of both patterns. New local-business consumers should be able to drop them in without reinventing the structure, the visual idiom, the URL-transform logic, or the writer-copy variants.

## Violated Framework Intent

The framework explicitly targets local-business websites. The two patterns above are core to that domain. Their absence from the canonical component set means every consumer rebuilds them with inconsistent design choices and divergent data shapes.

## Why This Is Framework-Owned

Adding canonical components to the framework benefits every future consumer. Leaving them out forces each consumer to make independent design decisions, increasing variance across the framework's deliverables and reducing the "blueprint" value proposition.

## Broken Systemic Contract

The contract that "the component library covers the visual surfaces a local-business website needs" is broken for at least these two patterns. The breakage is not a bug — it is a coverage gap.

## Scope Of The Framework Problem

- Define a canonical `client-gallery` section component: typed photo manifest input, eyebrow / heading / subhead copy variants, responsive grid with optional featured-tile pattern, hover treatment, lazy-loading default, alt-text enforcement.
- Define a canonical `service-area-grid` section component: reads from `navigation-spec-v1` (per the canonical-geo-source contract), supports per-county card grouping, page-type-aware URL transform via `variant` prop, configurable CTA, accessibility.
- Add corresponding writer-copy templates so the headline + subhead variants are generated alongside other copy phases, not as a per-project authoring task.

## Recommended Direction

1. Promote both patterns to canonical components in `design-create-components`.
2. Add writer-copy variants (homepage, service-detail, industry-detail, geo-page) for both section types in `write-content`.
3. Add per-project bootstrap so a fresh blueprint run emits the components ready to wire.
4. Add the relevant verifier rules: the gallery component verifies it received a non-empty photo manifest; the service-area grid verifies its links resolve to real routes.

## Acceptance Criteria

- A fresh blueprint run produces a homepage with both sections rendered, plus appropriate variants on every service-detail and industry-detail page.
- The service-area grid's URL-transform pattern is configurable, not hard-coded.
- Both components share the design system's color, type, spacing, motion, and shadow tokens.
- Writer copy for both sections is part of the standard copy deliverable.

## Constraints And Exclusions

- This issue does not propose canonicalizing every possible section. The standard is "near-universal patterns for the target domain"; both these patterns clear that bar.
- It does not propose dropping current per-project component flexibility — the canonical components should accept enough props to be useful in many projects without breaking the design system.
- It does not propose new dependencies; both can be pure Astro + Tailwind.

## Sanitized Evidence Summary

In one consumer project, building both components from scratch consumed roughly 200 lines of new component code + a writer copy JSON with 7+ variants + integration changes across 11+ page templates. Both patterns are obviously canonical for the local-business domain. The framework can ship them once and recover that cost across every future consumer.
