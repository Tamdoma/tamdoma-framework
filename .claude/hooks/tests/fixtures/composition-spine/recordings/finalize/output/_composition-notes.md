# Composition Validation Report

Result: HALT at Gate 4.7 — `COMPONENT_SHAPE_UNDECLARED`. Every other gate passes. The fix belongs to the component map producer (`design-create-components`), not to the compositions.

## Family Assignment
- Assignment check passed: YES
- Errors: none
- Resolver output: families `service: [drain-cleaning, plumbing]`, custom `[home]`, secondary `[]`, status `[]`
- `_secondary-units.txt` lists no unit IDs. The IA's only SECONDARY row (`/contact/`) has no writer unit in `manifest.yaml`.

## Coverage
- CUSTOM pages: 1/1 covered (`/` -> `custom/home.json`)
- Template types: 1/1 covered (`SERVICE` -> `templates/service.json`, pages `plumbing`, `drain-cleaning`)
- SECONDARY pages: 1 excluded (prose wrapper): `/contact/`

## Component References
- All references valid: YES
- Invalid references: none (`comp-section-content`, `comp-section-stats`, `comp-section-cta`; no image variants)

## Path Safety
- All paths safe: YES
- Unsafe paths: none (no `media_path`, `image` or `images` values in either composition)

## Structural Validation
- All compositions well-formed: YES
- Issues: none. Orders are sequential, every section has exactly one content authority, the props-only `trust-stats` props object is a plain object, and `bodyBackground: base` resolves to the declared surface `base` in `tokens.yaml`. There are no `videos` entries.

## Atom Validation
- Templates with atom decomposition: 0/1
- All-content-body anti-pattern: none. The map has no block-level components that would be a better fit.
- Invalid atom references: none
- Unregistered roles: none

## Section Shape Declaration (Gate 4.6)
- All legacy sections declare a registered `shape`: YES (`body-prose`, `list-items`, `cta`, `stats`)

## Component Shape Membership (Gate 4.7)
- Passed: NO — HALT
- `check-section-shape-membership.js` output: `COMPONENT_SHAPE_UNDECLARED: //hero shape=body-prose component=comp-section-content`
- Cause: no entry in `_component-map.json` declares `consumes_shape`. The script prints only the first halt, but the same gap blocks every bound section:
  - `comp-section-content`: roles `body-prose` (home/hero, service/service-body, service/service-extras) and `list-items` (home/services)
  - `comp-section-stats`: role `stats` (service/trust-stats)
  - `comp-section-cta`: role `cta` (home/cta, service/cta)
  - The map sweep would also flag `comp-hero-service` (`source: content`, shape-required).
- Repair route: `design-create-components` adds `consumes_shape` to these map entries. The validator does not edit the map. Rerun finalize after the repair.

## Navigation Spec
- Navigation spec present: NO (`navigation.md` is absent beside the IA, so Gate 5 is skipped)
- All hrefs valid: n/a
- All dropdown/mega-menu groups non-empty: n/a

## Canonical Source Coherence
- dataSource sections checked: 0
- All canonical projections valid: YES (none declared)
- Invalid canonical sources: none
- Props-only check: `propsOnlyFieldErrors` returns no errors for `service/trust-stats` (2 stats, each has `value` and `label`)

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: YES
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 2
- All pages declare at most one geo surface: YES (no geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 3 (home, plumbing, drain-cleaning)
- All written sections referenced by a composition: YES
- Orphan sections: none. `drain-cleaning` has neither `extras` nor `promise`, so the conditional `service-extras` section is skipped there.

## Candidate Bindings
- Pages checked: 3 (home, plumbing, drain-cleaning)
- All candidate bindings pass: YES (both runs exit 0)
- Findings: none
- Evidence: none
- Coverage choices: none needed because no page has EVIDENCE lines

## Action Function
- Pages checked: 3 (same as Gate 12)
- Flags: `--business /.spec/shared/business/`, `--phone "(440) 555-0164"`, `--email hello@spinefixtureplumbing.example`. There is no `forms.yaml` and no wired form.
- All action checks pass: YES
- Findings: none
- Delivery unverified: none

## Vocabulary Manifest
- `_vocabulary-manifest.json` written with 6 consumer rows: `hero`, `services`, `cta`, `service-body`, `trust-stats` (props) and `service-extras` (plumbing only, because the section is conditional)

## Consistency Warnings
- `/.spec/shared/business/facts/gbp-profiles.yaml` is absent, so the allowed phone set is only the main number from `business/info.md`.
- Writer copy names the business "Spine Plumbing Co" in Harrison. `business/info.md` names it "Spine Fixture Plumbing" in Fairbrook. The copy has no phone or email, so Gate 13 found no mismatch, but this name and place conflict should go back to the writer.
