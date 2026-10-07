# Brief: shape-acceptance (composition-contract)

## Intake
issues/chart/composition-contract/INTAKE.md sources #154 (body-prose with lists/tables, framing-only gallery, H2+paragraph CTA, H3-row list-items, hero H1 taken as subheadline), #165 (H2 dropped when H3 follows directly), #163 (hero-minimal, extraction skips hero projection). Agent findings INTAKE.md:325-329: shape detection is private to the extractor (A); shape contract section-shape-contract.ts:3-18,73-78,103-108 and extract-template-family.ts:213-221,353-354,438-445 (B R04); point fixes without a fork: #165 H2 kept (splitUnits :196-209), hero by role, H1 kept.

## Question
Q1: Keep strict writer patterns and rework compositions at design time, or accept named prose/list/table/framing/H3-row structures with explicit projections, including ordered multi-source groups (authority 1a)?

## Carries
- Taken: issues/chart/composition-contract/forks/authority.md `## Taken` (sources list, props-only entry, consumer IDs, per-source parse then ordered projection, scalar conflicts need approved framing or named projection).
- Fog: shared shape detector between design and build (A D6). Say whether this fork should settle it.
- Related open forks, do not answer: forks/role-fields.md (eyebrow/CTA required), forks/cta-placement.md.

## Locks
- Approved compositions and components are not redesigned to fit the extractor.
- Writer picks one canonical pattern per section from its wireframe role (write-content/kit/contracts.md:331-342, kit/templates.md:291-296). Composer declares `shape` later (composition-validator.md:116-124). Today the first mismatch check is the build HALT.
- Leaves are designed from HEAD, never ported from Stopsol patches.

## Ask
Write your independent view to issues/chart/composition-contract/slots/shape-acceptance-B.md. Do not read shape-acceptance-A.md. Inspect HEAD and cite file:line. Cover:
1. Where a declared shape vs writer content mismatch should be caught (design time, build, both) and by which one detector.
2. Which of the five #154 patterns are legit writer output the role should accept, and how each projects into component props (body-prose any markdown, framing-only gallery, H2+paragraph CTA, H3-row list-items, hero H1).
3. How multi-source groups (authority 1a) project per role.
Give 2-3 options per question with one recommendation, plain language, pitfalls each avoids, and what each breaks or invites later.
