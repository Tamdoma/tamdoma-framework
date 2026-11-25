# Composition Validation Report

## Coverage
- CUSTOM pages: 1/1 covered (`custom/home.json`)
- Template types: 0/0 covered
- SECONDARY pages: 0 excluded (`_secondary-units.txt` is comment-only)

## Component References
- All references valid: YES (comp-hero-home, comp-section-stats, comp-section-content, comp-section-cta)
- Invalid references: none

## Path Safety
- All paths safe: YES (no media_path values; no photo pool or mockup supplied)
- Unsafe paths: none

## Structural Validation
- All compositions well-formed: YES
- Orders 1-4 sequential. Each section has one content authority (scalar `content_source`).
- Backgrounds: bodyBackground `canvas` (declared). hero omitted (inherit). stats `component_owned` comp-section-stats/banded. body `paper` (declared). cta `""` (inherit). Highest-order section (4) is the cta section.
- Issues: none

## Atom Validation
- Templates with atom decomposition: 0/0 (no templates)
- All-content-body anti-pattern: none
- Invalid atom references: none
- Unregistered roles: none

## Section Shape
- Legacy shapes: hero, stats, body-prose, cta. `check-section-shape-membership.js` -> PASS: shape membership

## Navigation Spec
- Navigation spec present: NO (no navigation.md beside the IA, gate skipped)

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check` exit 0, custom: [home])
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0

## Canonical Section Coherence
- canonical local-business sections checked: 0

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (zero)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 1 (writer/homepage.md)
- All written sections referenced by a composition: YES (hero, stats, body, cta)
- Orphan sections: none

## Candidate Bindings
- Pages checked: 1
- All candidate bindings pass: YES (`check-candidate-bindings.js` exit 0, no output)
- Findings: none
- Evidence: none
- Coverage choices: none needed (no EVIDENCE lines)

## Action Function
- Pages checked: 1
- All action checks pass: YES (run with `--business .spec/shared/business/`, exit 0)
- Findings: none
- Delivery unverified: none (link CTA to /contact/, no form)
- Note: business data dir is empty, so no phone/email checks ran.

## Consistency Warnings
- none
