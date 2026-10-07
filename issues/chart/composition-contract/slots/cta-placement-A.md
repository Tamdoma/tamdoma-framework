# cta-placement: A view (written before reading B)

HEAD 09f8b8047, 2026-10-06.

## Surface
- Rule 17 CTA-terminal (design-create-compositions/kit/contracts.md:318), Gate 10 item 1 HALT CTA_TERMINAL_MISSING (finalize/composition-validator.md:241), producer guidance (build/template-composition.md:181, build/page-composition.md:158), fixture validateCtaTerminal (scripts/verify-composition-rules-fixtures.js).
- Delivered by L05 (compositions-rules brief:4,10-12) after intake A70 found pages without a CTA.
- Landing pages have their own CTA strategy in the wireframe (arch-design-landing-wireframe/SKILL.md:58,101-102) and a no-navigation validation guarding the CTA path (_shared/subroutines/validation/no-navigation.md:7).
- role-fields Taken already makes every CTA the approved design shows require a working label and target, or submit label and action.

## D1 · Position and presence
- 1a (recommended): drop rule 17 in all four places. Position and presence follow the approved wireframe and design. Function check kept: every action the design shows works (role-fields Taken), links resolve, form actions are wired. Agent design review flags a conversion page (service, location, industry, solution, homepage) with no visible action as a finding for the composer, never a HALT. A70's purpose (pages that forget to ask for the sale) moves to that review.
- 1b: replace with "has a non-conditional CTA anywhere" (Stopsol). Still forces a CTA on 404, privacy and legal pages and counts a role label, not a working action.
- 1c: presence HALT only on conversion page types. Keeps a form rule with a page-type list that can disagree with the design.

## Effects
- surfaces fork unaffected. Fixture: cta-early contact page passes, legal page without CTA passes, a shown CTA with a broken target fails.
