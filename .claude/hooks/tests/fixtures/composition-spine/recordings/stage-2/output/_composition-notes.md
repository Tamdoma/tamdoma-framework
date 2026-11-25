# Composition Validation Report

Scope: SERVICE template only (`templates/service.json`), per handoff objective.

## Coverage
- Template types: 1/1 covered (service: plumbing, drain-cleaning)
- CUSTOM pages: Home (`/`) is CUSTOM in the IA but has no writer unit in the fixture manifest; out of this handoff's scope, not composed
- SECONDARY pages: contact (prose wrapper, no composition)

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check`, exit 0)

## Component References
- All references valid: YES (comp-section-content, comp-section-stats, comp-section-cta)

## Path Safety
- All paths safe: YES (no media_path values)

## Structural Validation
- All compositions well-formed: YES (orders 1-4, one authority per section)

## Atom Validation
- Templates with atom decomposition: 0/1 (no block-level atoms in the map)
- Invalid atom references: none
- Unregistered roles: none

## Section Shape Membership
- `check-section-shape-membership.js`: PASS

## Navigation Spec
- Navigation spec present: NO (no navigation.md beside the IA; gate skipped)

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats, 3 stats with value + label)

## Canonical Section Coherence
- canonical local-business sections checked: 0

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (zero)

## Orphan Section Coverage
- Written pages checked: 2
- All written sections referenced: YES (plumbing: intro, detail, extras, promise, cta; drain-cleaning: intro, detail, cta; service-extras is conditional and fully absent on drain-cleaning)

## Candidate Bindings
- Pages checked: 2
- All candidate bindings pass: YES (exit 0)
- Findings: none
- Evidence: none

## Action Function
- Pages checked: 2
- All action checks pass: YES (exit 0, with --business, --phone, --email)
- Findings: none
- Delivery unverified: none

## Consistency Warnings
- none
