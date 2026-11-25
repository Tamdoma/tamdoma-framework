# Composition Validation Report

## Coverage
- CUSTOM pages: 0/0 in writer manifest (IA lists Home as CUSTOM, but no writer unit exists for it in this fixture)
- Template types: 1/1 covered (templates/service.json, pages: plumbing, drain-cleaning)
- SECONDARY pages: none in writer manifest (Contact has no writer unit), `_secondary-units.txt` is empty

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check` exit 0, families.service = [drain-cleaning, plumbing])

## Component References
- All references valid: YES (comp-section-content, comp-section-stats, comp-section-cta)

## Path Safety
- All paths safe: YES (no media_path values)

## Structural Validation
- All compositions well-formed: YES (order 1-4, one authority per section, consumer set on both multi-source sections and the props-only section)
- Backgrounds: all sections inherit the page surface

## Atom Validation
- Templates with atom decomposition: 0/1 (no block-level atoms exist in the component map)

## Section Shape Declaration
- service-body: body-prose, trust-stats: stats, service-extras: body-prose, cta: cta

## Component Shape Membership (Gate 4.7)
- FAILED: `COMPONENT_SHAPE_UNDECLARED: service/service-body shape=body-prose component=comp-section-content`
- Cause: the fixture `_component-map.json` declares no `consumes_shape` on any entry. Producer: design-create-components. Not fixable in the composition.

## Navigation Spec
- Navigation spec present: NO (no navigation.md beside the IA)

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats, stats[] has 2 items, each with value and label)

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (zero)

## Orphan Section Coverage
- plumbing: intro, detail, extras, promise, cta all referenced
- drain-cleaning: intro, detail, cta all referenced. service-extras is conditional and both its sources are absent, so it is skipped

## Candidate Bindings
- Pages checked: 2 (plumbing, drain-cleaning)
- All candidate bindings pass: YES (exit 0, no findings, no EVIDENCE lines)

## Action Function
- Pages checked: 2
- All action checks pass: YES (cta binds ctaHref to the writer link /contact/)
- Contact checks: not run, no business_data_path in the handoff
- Delivery unverified: none (no forms)

## Consistency Warnings
- trust-stats values restate writer facts (licensed plumber, same-week visits). The design evidence shows no stat values.
