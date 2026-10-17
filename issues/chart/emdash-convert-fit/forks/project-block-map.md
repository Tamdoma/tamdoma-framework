# Project block map

## Question
Q1: How does a project add section block types beyond the 13 kit roles?
- A validated project-owned rows file merged over the kit map, rejecting collisions before writes (A,B).
- Rows derived from each section's data shape and component (C).

Q2: When two components share one role, does conversion support both through explicit renderer identity, or refuse up front?

### Carries
- [fit-scope](fit-scope.md): incompatibilities are refused up front.
- Never offer an untyped passthrough that claims editability without a valid EmDash schema (B).

## Findings
- `build-seed.ts:263-265` loads only the kit `block-map.json`, and `block-mapping.ts:145-149` throws ROLE_UNMAPPED for other roles (C).
- `block-mapping.ts:161` and `build-seed.ts:549-553` keep the first component per slug, so components sharing a role collapse even with no duplicate keys in a rows file (B rebuttal R4). B recommends support through explicit block and renderer identity, proven by a two-components/one-role fixture.
- The runtime adapter `kit/emdash/adapters.ts:206-223` is already generic over fields and repeaters (C).
- Fit round 2026-10-16 [fit-merged](../slots/fit-merged.md) Q3: a project-owned rows file in the kit row shape, additions only, merged with the 13 kit rows. Refused before writes, naming both sources: a kit role reused, a block type colliding after `toSchemaSlug`, duplicate project roles, invalid rows. Same-role renderer variants are refused up front with both components named; the fix is a new role plus a project row. No kit-row overrides and no derivation from section data (A,B,C). No peer rebuttal on this.
- One loader for every reader (B): `add-offer.ts:250` reloads the kit map separately, so a conversion-only merge would break later offers.
- Project rows need a non-null `blockType` (C).
- Location differs: C and A, beside the composition maps (`<composition_maps>/block-map.project.json`, found through `--composition-maps`, which build-seed and add-offer already take, `add-offer.ts:8,240`); B, a fixed documented project path.
- Focused check on the operator's Q2 answer, 2026-10-16 ([B](../slots/block-map-check-B.md), [C](../slots/block-map-check-C.md)): `SECTION_SHAPE_VOCABULARY` is the closed list of the 13 kit roles (`_shared/schemas/section-shape-contract.ts:134-139`, `generate-emdash-block-map.ts:1-5`), not a component standard; registering a role there edits a framework file and collides with Q1 (B,C). The standard that governs a split block is the `BlockMapRow` shape (`dev-build-emdash/scripts/lib/block-mapping.ts:35-40`) with the generator's field conventions (`generate-emdash-block-map.ts:9-25`), and a component that accepts the props the adapter makes from the row (`kit/emdash/adapters.ts:200-223`, `pattern-emdash-sections.astro:42`) under the component-build contract (`dev-build-astro/subroutines/phases/component-build.md:80,105`) (B,C). Switching a section's role changes its default data key, and missing data is skipped silently (`offer-content.ts:62,248-250`), so the split keeps the original binding with an explicit `content_source` (B). Hero is a separate page-field path (`build-seed.ts:545` one global hero component, `offer-content.ts:227-236`, `pattern-emdash-sections.astro:35-42`, `adapters.ts:245`), so the generic split does not apply to two hero designs (B).

## Taken
Operator 2026-10-16: "1a | 2 - just build the different component according to the framework standards. But tell the operator first to decide |"

Q1, 1a: the site keeps its own extra block list. Reason: no framework file edit, so no clash on framework updates (#233). Binding:
- A project-owned rows file `<composition_maps>/block-map.project.json`, found through `--composition-maps`, in the `BlockMapRow` shape, additions only, merged with the kit rows by one loader that build-seed and add-offer both use (`add-offer.ts:250` reloads the kit map today). (A,B,C)
- Refused before any write, naming both sources: a kit role reused, a block type colliding after `toSchemaSlug`, duplicate project roles, invalid rows, a null `blockType`. (A,B,C)
- Foreclosed: deriving rows from section data; editing kit files; kit-row overrides.

Q2, operator's free-text answer as A reads it, corrected by the focused check: two different components under one role are a fit finding before any write, naming the role and both components. The convert route stops and shows it to the operator, who decides between building the second design as its own site block and using one design for both. Binding:
- On "build it", the agent running the convert route adds a project role and a project row for the second design, switches the sections that use it to the new role in the project's own composition files while keeping their data binding through an explicit `content_source` set to the original key, reuses the existing component when it already accepts the props the adapter makes from that row, and otherwise adjusts it under the component-build contract. Then the whole conversion check runs again from the start, including seed content and crawl-compare. (operator, B, C)
- The new role is site-only. The static pipeline does not know it, which holds because conversion freezes the static build (C).
- No kit file or `SECTION_SHAPE_VOCABULARY` edit, no new script, no same-role variant support.

Follow-up, operator 2026-10-16: "1a" (after asking "what does top banner mean? Is it a hero section or navigation"; answered: the hero section).
Hero, 1a: two different hero components on one site stay a fit finding; the convert route stops and the operator picks one hero design for both. The generic split does not apply to hero (B). Reason: hero is stored as page fields with one global hero component (`build-seed.ts:545`), so making a second hero a normal block moves its content and render path. Foreclosed: converting a second hero into a normal block in v1.
