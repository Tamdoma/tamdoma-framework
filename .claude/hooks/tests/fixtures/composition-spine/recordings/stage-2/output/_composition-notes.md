# Composition Validation Report

## Coverage
- CUSTOM pages: 0/0 composed in this run (home is in the IA but has no writer unit; out of objective scope)
- Template types: 1/1 covered (templates/service.json)
- SECONDARY pages: 1 excluded (contact, prose wrapper)

## Component References
- All references valid: YES
- Invalid references: none

## Path Safety
- All paths safe: YES (no media paths bound)

## Structural Validation
- All compositions well-formed: YES
- Orders 1-4 sequential. Backgrounds use declared names base, card, elevated. bodyBackground base.
- Authority forms: service-body ["intro","detail"], trust-stats "props", service-extras ["extras","promise"] (conditional), cta "cta"

## Atom Validation
- Templates with atom decomposition: 0/1 (no atom components in the map)
- All-content-body anti-pattern: none (stats and cta use specific components)
- Invalid atom references: none
- Unregistered roles: none (shapes body-prose, stats, body-prose, cta)

## Navigation Spec
- Navigation spec present: NO (no navigation.md beside the IA, gate skipped)

## Family Assignment
- Assignment check passed: YES (families.service = drain-cleaning, plumbing)
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats, propsOnlyFieldErrors returned none)

## Canonical Section Coherence
- canonical local-business sections checked: 0

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (zero)

## Orphan Section Coverage
- Written pages checked: 2
- All written sections referenced by a composition: YES
- plumbing: intro, detail, extras, promise, cta all mapped. drain-cleaning: intro, detail, cta mapped, conditional service-extras fully absent and skipped.

## Candidate Bindings
- Pages checked: 2 (plumbing, drain-cleaning)
- All candidate bindings pass: YES
- Findings: none

## Action Function
- Pages checked: 2
- All action checks pass: YES (run without --phone/--email/--forms-config, no business profile or forms.yaml in inputs)
- Delivery unverified: none (no wired forms)

## Consistency Warnings
- none
