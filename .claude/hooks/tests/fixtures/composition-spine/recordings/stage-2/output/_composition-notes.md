# Composition Validation Report

## Coverage
- CUSTOM pages: 0/0 covered (Home is in the IA but has no writer unit in this fixture family)
- Template types: 1/1 covered (templates/service.json)
- SECONDARY pages: 1 excluded (contact)

## Component References
- All references valid: YES
- Invalid references: none

## Path Safety
- All paths safe: YES
- Unsafe paths: none (no media_path values)

## Structural Validation
- All compositions well-formed: YES
- Issues: none. Orders 1-4 sequential. Backgrounds base, card, elevated are declared in tokens.yaml.

## Atom Validation
- Templates with atom decomposition: 0/1
- All-content-body anti-pattern: none (stats and cta use specific components)
- Invalid atom references: none
- Unregistered roles: none

## Navigation Spec
- Navigation spec present: NO (no navigation.md beside the IA; gate skipped)

## Family Assignment
- Assignment check passed: YES (families.service = drain-cleaning, plumbing)
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats, propsOnlyFieldErrors returned none)
- Invalid canonical sources: none

## Canonical Section Coherence
- canonical local-business sections checked: 0

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (zero)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 2
- All written sections referenced by a composition: YES
- Orphan sections: none. drain-cleaning lacks extras and promise, both on the conditional service-extras section.

## Candidate Bindings
- Pages checked: 2 (plumbing, drain-cleaning)
- All candidate bindings pass: YES
- Findings: none

## Action Function
- Pages checked: 2
- All action checks pass: YES
- Findings: none
- Delivery unverified: none (no forms, no contact flags supplied)

## Consistency Warnings
- none
