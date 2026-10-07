# role-fields: A view (written before reading B)

HEAD 09f8b8047, inspected 2026-10-06.

## Surface
- Role requirements: hero required_fields heading, eyebrow, subheadline (_shared/schemas/section-shape-contract.ts:123-131). cta requires ctaText, ctaHref (:73-80).
- Per-page-type table §G (dev-build-astro/kit/contracts.md:336-346): service/location/core/solution/industry heroes need eyebrow, heading, subheadline, ctaText, ctaHref, all three non-writer fields "satisfied through composition props". Gate: finalize coverage.md Step 4.1 (:66-80), HALT SECTION_FIELD_EMPTY. Hero lookup by key spelling only (:76).
- Producers: page-composition Step 6b mockup enrichment extracts only visible decisions (labels, heading splits, stats, quotes) (design-create-compositions/subroutines/build/page-composition.md:116-141). It names no eyebrow or CTA extraction. Templates get no mockup at all (template-composition.md:56, mockup_path always null). So for 21 service pages nobody can produce the required eyebrow or CTA.
- No website-level primary action source exists. Only the landing wireframe has primary_cta_goal (arch-design-landing-wireframe/SKILL.md:58,138).
- L06 reason: eyebrow and subheadline were silently dropped (closed slot-and-hero-fields brief). That is a function problem: content the component shows went missing.

## D1 · Where "required" comes from
- 1a (recommended): required = what the approved component actually shows. The component's typed Props (non-optional props, Gate 8 parser) plus the slots visible in its approved sample or mockup section. Page-type table §G removed. Function check: no shown slot blank. L06 function kept, because an eyebrow the component shows is still required. Agent rendered review compares with the approved design for slots a loose Props type hides.
- 1b: keep §G, drop eyebrow only (Stopsol). Still a fixed list that can disagree with the next design.
- 1c: keep §G as is. Forces invented text (#155), against the lock.

## D2 · Who produces each value
- heading, subheadline: writer (hero H1 and first paragraph, shape-acceptance Taken). Tagline never substitutes for subheadline (A D1/D7).
- eyebrow, ctaText, ctaHref:
  - 2a (recommended): composition carries every visible literal from the approved design into props, CTA label and target included. Custom pages from the mockup section (Step 6b gains eyebrow and CTA). Templates from the approved component sample or template mockup the family was designed from, so templates get a design input they lack today. A writer inline link is used when the design shows a button and the writer gave one (precedence §F).
  - 2b: one site-level primary action (label + target) in business inputs, used for any shown button without a per-section value. Simple, but a new input and wrong when sections use different actions.
  - 2c: writer writes CTA lines. Writer does not know the design's buttons.

## D3 · #155 side finding (targeted route needs inputs of two subroutines for a one-file edit)
Not this chart's destination. Candidate home: workflow-point-repairs or mockup-delivery direct-route (taken). Check charts before placing.

## Done-criteria (pending)
Hero with no eyebrow in the approved component passes with none, hero whose component shows an eyebrow fails when blank, form CTA with no writer link gets its label and target from composition props, template family heroes get CTA props without a hand-made targeted run, hero found by role not key, tagline never fills subheadline.
