# Composition Validation Report

## Coverage
- CUSTOM pages: 1/1 covered (`custom/home.json`)
- Template types: 0/0 covered
- SECONDARY pages: 0 excluded

## Component References
- All references valid: YES (comp-hero-home, comp-section-stats, comp-section-content, comp-section-cta)
- Invalid references: none

## Path Safety
- All paths safe: YES (no media paths assigned)
- Unsafe paths: none

## Structural Validation
- All compositions well-formed: YES
- Orders 1-4 sequential, one writer source per section
- bodyBackground `canvas` is declared
- Section backgrounds: hero inherits (`""`), stats `component_owned` (comp-section-stats / banded), body `paper`, cta `hero`. All string names are declared (canvas, paper, ink, hero).
- Issues: none

## Atom Validation
- Templates with atom decomposition: 0/0
- All-content-body anti-pattern: none
- Invalid atom references: none
- Unregistered roles: none

## Navigation Spec
- Navigation spec present: NO (no `navigation.md` beside the IA, gate skipped)

## Canonical Source Coherence
- dataSource sections checked: 0
- All canonical projections valid: YES

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: YES

## Composition Structure
- Compositions checked: 1
- All compositions end on a non-conditional CTA: YES (order 4, shape `cta`)
- All pages declare at most one geo surface: YES (none)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 1 (`writer/homepage.md`, route `/`)
- All written sections referenced by a composition: YES (hero, stats, body, cta)
- Orphan sections: none

## Consistency Warnings
- none
