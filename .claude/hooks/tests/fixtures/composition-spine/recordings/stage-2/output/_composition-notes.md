# Composition Validation Report

## Coverage
- Template types: 1/1 in scope (SERVICE -> templates/service.json, pages plumbing, drain-cleaning)
- CUSTOM pages: home is out of scope for this handoff (objective names only the SERVICE template)
- SECONDARY pages: 1 excluded (contact, prose wrapper)

## Component References
- All references valid: YES

## Path Safety
- All paths safe: YES (no media paths)

## Structural Validation
- All compositions well-formed: YES
- Authority forms: service-body ["intro","detail"], trust-stats "props", service-extras ["extras","promise"] (conditional), cta "cta"

## Atom Validation
- Templates with atom decomposition: 0/1 (legacy shape mode, roles body-prose, stats, body-prose, cta)
- All-content-body anti-pattern: none
- Invalid atom references: none
- Unregistered roles: none

## Navigation Spec
- Navigation spec present: NO (no navigation.md in IA)

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats, propsOnlyFieldErrors returned none)

## Canonical Section Coherence
- canonical local-business sections checked: 0

## Composition Structure
- Compositions checked: 1
- All compositions end on a non-conditional CTA: YES
- All pages declare at most one geo surface: YES (none)

## Orphan Section Coverage
- Written pages checked: 2
- All written sections referenced by a composition: YES
- Orphan sections: none (drain-cleaning lacks extras and promise, so the conditional service-extras section is skipped there)

## Candidate Bindings
- Pages checked: 2 (plumbing, drain-cleaning)
- All candidate bindings pass: YES (check-candidate-bindings.js exit 0)
- Findings: none

## Consistency Warnings
- Background rhythm: base, card, base, elevated. On drain-cleaning the skipped conditional leaves card then elevated, still no parity clash.
