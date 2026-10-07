# Brief: authority (composition-contract)

## Intake
issues/chart/composition-contract/INTAKE.md, sources #139 (one component renders two written sections, orphan rule fires), #157 (props-only stats band must declare content_source, becomes an N:1 consumer and halts N1_SOURCE_UNRESOLVED), #153 (family membership by page_type). Agent findings at INTAKE.md:325-329. Framework HEAD 09f8b8047, Stopsol on release dbfc9b7db. Leaves are designed from HEAD and never ported from Stopsol patches.

## Question
Q1: Keep one writer source per section, or an explicit authority union (ordered sources array, props-only marker)?

## Carries
- L05 issues/closed/website-build-contracts/compositions-rules/brief.md:4,10-12 (orphan-section rule and gate).
- Related open forks in this chart: forks/shape-acceptance.md, forks/role-fields.md, forks/family-membership.md. Do not answer them, but say what each option here forces on them.
- Taken elsewhere: issues/chart/media-delivery/forks/media-copy.md Taken (every image slot is assigned before the composition audit).

## Locks
- Approved mockup canon is not redesigned to fit the contract (no splitting a carried component).
- Writer unit specs fix section IDs, so written sections are not merged to fit.
- Existing finding: a merged_sources annotation beside content_source creates two truths (A D4/D5, B C11-Q1).

## Ask
Write your independent view to issues/chart/composition-contract/slots/authority-B.md. Do not read authority-A.md. Inspect HEAD (design-create-compositions kit/contracts.md rules 13 and 19, composition-validator.md Gates 2 and 11, verify-composition-rules-fixtures.js, dev-build-astro kit/contracts.md Section C, phases/content-extraction.md Step 3 item 9, scripts/verify-composition-coverage.js, _shared/schemas/section-shape-contract.ts required_fields) and cite file:line. Cover:
1. How a section with several written sources (1:N) should be expressed, and how extraction projects them into one component entry.
2. How a section that takes nothing from the writer (props-only) should be expressed, given most shapes have required_fields [] so "props cover required fields" alone proves nothing.
3. What each option breaks or invites later (orphan rule, N:1 slicing, coverage verify, template content_mapping, data keys).
Give 2-3 options per question with one recommendation, plain language, and the pitfalls each avoids.
