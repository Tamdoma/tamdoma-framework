# Composition Validation Report

Verdict: HALT. Gates 4, 8 and 11 fail on `custom/home.json`. `templates/service.json` passes every gate.

## Coverage
- CUSTOM pages: 1/1 covered (`/` -> `custom/home.json`)
- Template types: 1/1 covered (SERVICE -> `templates/service.json`)
- SECONDARY pages: 1 excluded (prose wrapper): `contact`

## Component References
- All references valid: YES
- Invalid references: none

## Path Safety
- All paths safe: YES
- Unsafe paths: none (no `media_path`, `images[]` or `mediaSource` values present)

## Structural Validation
- All compositions well-formed: NO
- Issues:
  - `custom/home.json` sections 1 and 2 declare `content_mapping: "props"`. `composition-v1` sections must declare `content_source` (Gate 4 item 5). The shared normalizer accepts either key, so this is a schema-field defect, not a runtime failure. Producer: composer.
- Backgrounds: `bodyBackground: base` (both files) and section backgrounds `base`, `card`, `elevated` resolve to declared design-system surfaces.

## Atom Validation
- Templates with atom decomposition: 0/1
- All-content-body anti-pattern: none (SERVICE uses `comp-section-content`, `comp-section-stats`, `comp-section-cta`)
- Invalid atom references: none
- Unregistered roles: none (`body-prose`, `stats`, `cta` all resolve in `section-shape-contract.ts`)

## Navigation Spec
- Navigation spec present: NO (no `navigation.md` beside the IA, gate skipped)
- All hrefs valid: N/A
- All dropdown/mega-menu groups non-empty: N/A

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check` exit 0: families `service: [drain-cleaning, plumbing]`, custom `[home]`)
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 3
- All canonical projections valid: N/A
- Invalid canonical sources:
  - HALT `SECTION_FIELD_EMPTY`: `home/home-intro:shown:blocks`. The section has no `props` object. Its literal values exist only in `binding.props`.
  - HALT `SECTION_FIELD_EMPTY`: `home/home-cta:shown:headline, shown:body, shown:ctaText, shown:ctaHref`. Same cause.
  - Producer: composer. Fix by copying the approved literals into a section-level `props` object.
  - `service/trust-stats` passes (3 stats, each with `value` and `label`).

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: N/A (no client-gallery, service-area-grid or `propsSource` sections)
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 2
- All pages declare at most one geo surface: YES (0 geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 2 (plumbing, drain-cleaning)
- All written sections referenced by a composition: NO
- Orphan sections:
  - HALT `ORPHAN_SECTION`: `[home, -]`. Route `/` has no writer unit in `manifest.yaml`, so the page file does not resolve. Producer: writer (the home unit was never written).
  - plumbing: `intro`, `detail`, `extras`, `promise`, `cta` all referenced.
  - drain-cleaning: `intro`, `detail`, `cta` referenced. Conditional `service-extras` skipped because both `extras` and `promise` are absent.

## Candidate Bindings
- Pages checked: 3 (plumbing, drain-cleaning, home)
- All candidate bindings pass: YES (`check-candidate-bindings.js` exit 0, no findings, on both files)
- Findings: none

## Action Function
- Pages checked: 3 (same pages as Gate 12)
- All action checks pass: YES (exit 0, no findings)
- Findings: none
- Contact and form checks not run. `/.spec/shared/business/` does not exist, so no `--phone`/`--email` values, and no `forms.yaml` exists for this project.
- Delivery unverified: none

## Consistency Warnings
- `custom/home.json` names the business "Spine Fixture Plumbing" in "Fairbrook, OH". The IA and both writer pages name it "Spine Plumbing Co" in Harrison.
- Chrome: only one template type, so cross-template chrome consistency is trivially met.
