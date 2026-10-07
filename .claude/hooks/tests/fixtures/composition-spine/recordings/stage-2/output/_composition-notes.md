# Composition Validation Report

## Coverage
- CUSTOM pages: 0/1 covered. Home (`/`) is outside this run's objective, which scopes work to the SERVICE template.
- Template types: 1/1 covered (`templates/service.json`, pages plumbing, drain-cleaning)
- SECONDARY pages: 0

## Component References
- All references valid: YES (comp-section-content, comp-section-stats, comp-section-cta, comp-header-main, comp-footer-main)
- Invalid references: none

## Path Safety
- All paths safe: YES (no media paths declared)

## Structural Validation
- All compositions well-formed: YES
- Orders 1-4 sequential. Each section declares exactly one authority:
  - 1 `["intro", "detail"]` consumer `service-body`
  - 2 `"props"` consumer `trust-stats`, props.stats has 2 items with value and label
  - 3 `["extras", "promise"]` consumer `service-extras`, conditional
  - 4 `"cta"` single source

## Atom Validation
- Templates with atom decomposition: 0/1. The map has no block-level atoms, so legacy `shape` mode is used.
- Unregistered roles: none (body-prose, stats, cta)

## Navigation Spec
- Navigation spec present: NO (no navigation.md beside the IA)

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats, non-empty stats[])

## Canonical Section Coherence
- canonical local-business sections checked: 0

## Composition Structure
- Compositions checked: 1
- All compositions end on a non-conditional CTA: YES (order 4)
- All pages declare at most one geo surface: YES (0)

## Orphan Section Coverage
- Written pages checked: 2
- All written sections referenced by a composition: YES
- drain-cleaning has neither `extras` nor `promise`, so conditional section 3 is skipped for it.

## Vocabulary Manifest
- Rows keyed by consumer ID: service-body (sources intro, detail), trust-stats (source props), service-extras (sources extras, promise), cta.
- No source has more than one consumer per page, so no shadow rows.
- Authority and consumer IDs checked with `content-authority.js`. trust-stats props checked with `propsOnlyFieldErrors` (no errors).

## Consistency Warnings
- No background parity violations, including drain-cleaning where section 3 drops out (card then elevated).
- Stats values ("Same-week", "Licensed") come from claims in the written pages. They are not measured numbers.
