# Brief: composition-contract-by-prop

## What

Change `.claude/skills/design-create-compositions/kit/contracts.md` Rule 13 and `dev-build-astro/scripts/lib/composition/content-authority.js` `normalizeContentAuthority` from one content authority per section to one authority per prop, so a section pairs writer sources for framing with the canonical projection for items; update its callers (`check-candidate-bindings.js`, `verify-composition-coverage.js`, `extract-template-family.ts`, `check-extracted-entries.js` where still present, `verify-composition-rules-fixtures.js`); delete `propsSource`, `canonical_section_props`, `service-area-framing`, Rule 16 and the keys in `write-content/kit/templates.md` and `write-content/subroutines/prep/extract-unit-specs.md`, `verify-canonical-section-coherence-fixtures.js` and the agent projection step in `dev-build-astro/subroutines/prep/shared-data-prepass.md`; re-record the composition and writer prep recordings whose model-facing input this changes under this leaf's grant.

## Why

#818: the contract allowed `content_source` or `dataSource`, not both; the unit-spec framing route is a second framing home no build file reads. Consumes canonical-list-binding's binding kind and projection.

## Done-criteria

1. A composition section with writer framing sources and a canonical projection passes the composition validator and `normalizeContentAuthority`; a prop bound twice fails naming the prop.
2. No live skill or script text names `propsSource`, `canonical_section_props` or `service-area-framing`, and the composition validator refuses a section carrying them.
3. The composition spine and the writer prep stages replay the re-recorded stages with the new contract text.
