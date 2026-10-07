# Brief: role-fields (composition-contract)

## Intake
issues/chart/composition-contract/INTAKE.md sources #155 (hero eyebrow and hero/CTA ctaText/ctaHref required from composition props that compositions never emit, approved page-hero renders no eyebrow, form CTA has no link in writer copy; also targeted route bundles two subroutines' inputs for a one-file prop edit) and #163 (finalize hero gate: hero-minimal not recognized, CTA required where no source exists, extraction skips hero projection). Agent finding: required-ness set at a stage that does not own the value (A).

## Question
Q1: Under the function lens, which hero and CTA fields are required (fixed by page type, or whatever the approved component shows on that page), and which stage produces each value (writer, composition props carried from the mockup)?

## Carries
- L06 issues/closed/website-verify-gates/slot-and-hero-fields/brief.md (eyebrow and subheadline were silently dropped, so they became required, with a per-page-type table in dev-build-astro kit/contracts.md §G :336-346 and finalize coverage.md Step 4.1 :66-80).
- Taken: forks/authority.md (props-only entries, consumer IDs, Gate 8 Props check extended), forks/shape-acceptance.md (agent fills blocks, function checks only, standing lens: nothing the approved design shows is blank; removing a form gate keeps the function it protected).
- A D1/D7 finding: a tagline never satisfies subheadline.
- Related open forks, do not answer: forks/cta-placement.md, forks/surfaces.md.

## Locks
- Approved designs are not changed to fit the contract, and no text is invented that the design does not show.
- Leaves are designed from HEAD, never ported from Stopsol patches.

## Ask
Write your independent view to issues/chart/composition-contract/slots/role-fields-B.md. Do not read role-fields-A.md. Inspect HEAD and cite file:line (section-shape-contract.ts hero/cta, kit/contracts.md §F/§G, finalize coverage.md Step 4.1, content-extraction-finalize.md Step 4.1 if present, design-create-compositions build/template-composition.md and build/page-composition.md on props from the mockup, component Props of page-hero/cta components if present). Cover:
1. Where "required" comes from: page-type table vs the approved component's rendered slots for that page, and how the check learns what the component shows.
2. Which stage owns eyebrow, ctaText, ctaHref, subheadline, and how compositions carry approved literals from the mockup into props.
3. The #155 targeted-route side finding: does it belong here or in another chart (check issues/chart/*/CHART.md).
Give 2-3 options per question with one recommendation, plain language, pitfalls each avoids, and what each breaks or invites later.
