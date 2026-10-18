# Composition Validation Report

Blueprint: advertising-landing-page. Offer: offer-a. Composition checked: `custom/landing-page.json` (route `/offer-a`).

## Coverage
- CUSTOM pages: 1/1 covered (landing-page)
- Template types: 0/0 covered
- SECONDARY pages: 2 excluded (prose wrapper): disclaimer, privacy-policy

## Component References
- All references valid: YES
- Invalid references: none
- Components used: comp-hero-home, comp-section-content, comp-section-stats, comp-section-cta. All are `needs-creation` in the component map.

## Path Safety
- All paths safe: YES
- Unsafe paths: none. The composition carries no `media_path`, `images[]`, or `mediaSource` values.

## Structural Validation
- All compositions well-formed: YES
- Issues: none
- `$schema` composition-v1, 10 sections, order 1-10 with no gaps, one `content_source` authority per section, no `props`/`images`/`videos` fields.
- Backgrounds: `bodyBackground: canvas` and section backgrounds `paper`, `ink` resolve to declared surfaces in tokens.yaml. Section 7 uses `component_owned` (comp-section-stats, banded).

## Atom Validation
- Templates with atom decomposition: 0/0 (no templates)
- All-content-body anti-pattern: none
- Invalid atom references: none
- Unregistered roles: none

## Section Shape Declaration
- Roles declared: hero, body-prose, stats, cta. All resolve in section-shape-contract.ts.

## Navigation Spec
- Navigation spec present: NO (no navigation.md on this blueprint, gate skipped)
- All hrefs valid: N/A
- All dropdown/mega-menu groups non-empty: N/A

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check --landing-census ... --offer-slug offer-a`, exit 0)
- Result: custom [landing-page], secondary [disclaimer, privacy-policy], families {}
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
- All pages declare at most one geo surface: YES (zero geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 1 (landing-page.md, via the landing census)
- All written sections referenced by a composition: YES
- Census sections: Hero, Problem, Solution, Benefits, Mechanism, Proof, Form (CTA), FAQ (objections), Final CTA. Each maps to one declared source (hero, problem, solution, benefits, mechanism, proof, form, faq, final-cta). `proof` feeds two consumers: proof-story and proof-stats.
- Orphan sections: none

## Candidate Bindings
- Pages checked: 1 (landing-page)
- All candidate bindings pass: YES (`check-candidate-bindings.js` exit 0, no finding lines)
- Findings: none

## Action Function
- Pages checked: 1 (same as Gate 12)
- All action checks pass: YES
- Findings: none
- Contact checks skipped: no business profile under `/.spec/shared/business/`, so no `--phone`/`--email` values exist.
- Forms provenance: no `forms.yaml` ledger exists, so `--forms-config` was not passed.
- Delivery unverified: `UNVERIFIED offer-a form delivery-unverified /offer-a`

## Consistency Warnings
- No template chrome to compare and no image assignments, so Gate 6 has nothing to flag.
- Composer-recorded gaps (from section rationales, non-blocking): the component map has no feature-list, process-steps, FAQ, or form component. Benefits, mechanism, and FAQ render through comp-section-content, and the form renders through comp-section-cta.
