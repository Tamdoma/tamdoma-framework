# Composition Validation Report

Result: HALT at Gate 4.6. All gates ran so the report lists every outcome.

## Coverage
- CUSTOM pages: 1/1 covered (`custom/landing-page.json`, route `/offer-a`)
- Template types: 0/0 covered
- SECONDARY pages: 2 excluded (prose wrapper): `disclaimer`, `privacy-policy`

## Component References
- All references valid: YES
- Invalid references: none (`comp-hero-home`, `comp-section-content`, `comp-section-form`, `comp-section-cta` all exist in `_component-map.json`; no image variants used)

## Path Safety
- All paths safe: YES
- Unsafe paths: none (no `media_path`, `images[]` or `mediaSource` values present)

## Structural Validation
- All compositions well-formed: YES
- Issues: none. `$schema` is `composition-v1`, 9 sections with order 1-9, each with one single-ID `content_source`. `bodyBackground: canvas` and section background `paper` resolve to declared backgrounds in `tokens.yaml`. Empty backgrounds inherit. No `props`, `images` or `videos` fields.

## Atom Validation
- Templates with atom decomposition: 0/0 (no templates)
- All-content-body anti-pattern: none
- Invalid atom references: none
- Unregistered roles: none in atoms

## Section Shape Declaration
- All roles registered: NO
- HALT: SECTION_SHAPE_UNDECLARED: /offer-a/form role=form
  - Section order 7 (`comp-section-form`, `content_source: form`) declares `shape: "form"`. `form` is not a role in `.claude/skills/_shared/schemas/section-shape-contract.ts`.
  - Side effect: Gate 13 runs `action-missing` only on `cta`-role sections, so this form section skipped the action check.
  - Producer: composer (`build/page-composition`). The component map entry `comp-section-form` also lists `consumes_shape: ["form"]` (producer: `design-create-components`).

## Navigation Spec
- Navigation spec present: NO
- Gate skipped: the landing blueprint has no IA `navigation.md`

## Family Assignment
- Assignment check passed: YES
- Command: `family-membership.ts check --compositions <output_path> --landing-census <landing_copy_path> --offer-slug offer-a` exited 0 with `{families: {}, custom: [landing-page], secondary: [disclaimer, privacy-policy]}`
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- All canonical projections valid: YES (none present)
- Props-only sections checked: 0
- Invalid canonical sources: none

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: YES (none present)
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (0 geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 1 (`landing-page.md`, sections from the landing census)
- All written sections referenced by a composition: YES
- The census names 9 sections (`hero`, `problem`, `solution`, `benefits`, `mechanism`, `proof`, `form`, `faq`, `final-cta`). Each maps to exactly one composition section and each composition source resolves to a census section.
- Orphan sections: none

## Candidate Bindings
- Pages checked: 1 (`/offer-a`)
- All candidate bindings pass: YES
- Command: `check-candidate-bindings.js custom/landing-page.json <landing_copy_path> <component_map> <output_path> - --landing-census <landing_copy_path> --offer-slug offer-a` exited 0
- Findings: none
- Note: every component-map entry has `status: needs-creation`, so no Props file was read. No `--component-root` was bound.

## Action Function
- Pages checked: 1 (same page as Gate 12)
- All action checks pass: YES (with the Gate 4.6 gap above)
- Contact checks skipped: no business profile under `/.spec/shared/business/`, so no `--phone`/`--email`
- Form provenance skipped: no `forms.yaml` exists, so no `--forms-config`
- Findings: none
- Delivery unverified: none printed. The form section binds no action, as its rationale states.

## Consistency Warnings
- Inputs `landing_copy_path` and `offer_slug` were absent from the finalize handoff. They were resolved the same way as the prep run: the blueprint path pattern and `blueprint_bindings.offer_slug: offer-a` in workspace state.
