# Composition Validation Report

Scope: SERVICE template only (`templates/service.json`), per handoff objective. The IA also lists Home (CUSTOM), which has no writer file and is outside this objective.

## Coverage
- Template types: 1/1 covered (service)
- CUSTOM pages: out of scope (home)
- SECONDARY pages: 0

## Component References
- All references valid: YES

## Path Safety
- All paths safe: YES (no media paths)

## Structural Validation
- All compositions well-formed: YES
- Authority forms: `["intro","detail"]` (service-body), `"props"` (trust-stats), `["extras","promise"]` conditional (service-extras), `"cta"` (cta)

## Atom Validation
- No `content_atoms` declared. Fixture map has no block-level components to decompose into.

## Navigation Spec
- Navigation spec present: NO (no `navigation.md` in IA)

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats). `propsOnlyFieldErrors` returned no errors.

## Canonical Section Coherence
- canonical local-business sections checked: 0

## Composition Structure
- Compositions checked: 1
- All compositions end on a non-conditional CTA: YES
- All pages declare at most one geo surface: YES (0)

## Orphan Section Coverage
- Written pages checked: 2
- All written sections referenced by a composition: YES

## Candidate Bindings
- Pages checked: 2 (plumbing, drain-cleaning)
- All candidate bindings pass: YES (check-candidate-bindings.js exit 0, no findings)
- Multi-source sections claim each source with one ref per source: service-body `blocks`->intro, `detail`->detail; service-extras `blocks`->extras, `promise`->promise. `shown` stays `["blocks"]`.

## Consistency Warnings
- None
