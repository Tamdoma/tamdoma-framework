# Composition Validation Report

Verdict: **HALT at Gate 4** — `BACKGROUND_UNDECLARED`. Route to `design-create-compositions` (composer).

Gates 4.5 through 13 were run read-only after the halt so the composer gets every blocker in one pass. Gate 7 (`_vocabulary-manifest.json`) was not emitted because the run halted.

Inputs: `custom/about.json`, `templates/service.json`, `_component-map.json`, IA `spine.md`, writer `manifest.yaml`, `tokens.yaml`. Declared backgrounds in `tokens.yaml` (`backgrounds:` keys): `default`, `card`.

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check` exit 0)
- Result: families `service` = drain-cleaning, leak-detection, plumbing-repair, sewer-repair, water-heaters; custom = about; secondary = privacy
- Errors: none

## Coverage
- CUSTOM pages: 1/1 covered (about)
- Template types: 1/1 covered (SERVICE)
- SECONDARY pages: 1 excluded (privacy, prose wrapper)

## Component References
- All references valid: YES
- Invalid references: none (all 10 component IDs exist in the map and match the `comp-*` pattern, all variants `base`)

## Path Safety
- All paths safe: YES
- Unsafe paths: none (no `media_path`, `images[]`, or `mediaSource` values present)

## Structural Validation
- All compositions well-formed: NO
- Issues (all `HALT: BACKGROUND_UNDECLARED`):
  - about, bodyBackground `bg-surface-base` (name `base` not declared; `bodyBackground` also accepts only a bare declared name)
  - about, order 1 hero (comp-hero), `bg-surface-base`
  - about, order 3 team (comp-section-content), `bg-surface-base`
  - about, order 4 cta (comp-block-cta), `bg-surface-elevated`
  - SERVICE, bodyBackground `bg-surface-base` (same as above)
  - SERVICE, order 1 hero (comp-hero), `bg-surface-base`
  - SERVICE, order 3 process-steps (comp-section-process-steps), `bg-surface-base`
  - SERVICE, order 5 cta (comp-block-cta), `bg-surface-elevated`
- Passing checks: `$schema` present, sections non-empty, order sequential, one content authority per section, `props` is a plain object.
- Note: `tokens.yaml` maps declared name `default` to the `bg-surface-base` color. The fix is either to use `default` (and `card`) in the compositions, or to have the design system declare `base` and `elevated`.

## Atom Validation
- Templates with atom decomposition: 0/1
- All-content-body anti-pattern: none (SERVICE uses distinct components per section)
- Invalid atom references: none
- Unregistered roles: none

## Section Shape Declaration
- All legacy sections declare `shape`; all values (hero, body-prose, list-items, process-steps, cta) are in `section-shape-contract.ts`.

## Navigation Spec
- Navigation spec present: NO (no `navigation.md` beside the IA, gate skipped)
- All hrefs valid: N/A
- All dropdown/mega-menu groups non-empty: N/A

## Canonical Source Coherence
- dataSource sections checked: 0
- All canonical projections valid: N/A
- Invalid canonical sources: none

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: N/A
- Invalid canonical sections: none
- Note: handoff `unit_specs_path` still holds placeholders (`/.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/`). No `comp-section-service-area-grid` section exists, so it was not needed this run.

## Composition Structure
- Compositions checked: 2
- All pages declare at most one geo surface: YES (zero geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 6 (about + 5 service members)
- All written sections referenced by a composition: YES
- Orphan sections: none

## Candidate Bindings
- Pages checked: 6
- All candidate bindings pass: NO
- Findings (page, consumerId, rule, target, producer):
  - every page, every section: `props-unavailable <component>:unreadable design-create-compositions` (no `component_root` was supplied and no `src/components` exists, so no `interface Props` could be read)
  - plumbing-repair, drain-cleaning, water-heaters, leak-detection, sewer-repair: `process-steps broken-relation process-steps#ordered-step-1..5 design-create-compositions` (5 lines per page)
  - about, and each of the 5 service pages: `cta action-missing cta-action design-create-compositions`

## Action Function
- Pages checked: 6
- All action checks pass: NO
- Findings: `cta action-missing cta-action design-create-compositions` on about and all 5 service pages (the `cta`-role section shows only heading and body, with no action prop)
- Contact checks: skipped (no business source at `/.spec/shared/business/`, so no `--phone`/`--email`)
- Form provenance: skipped (no `forms.yaml`)
- Delivery unverified: none

## Consistency Warnings
- Only one template type, so there is no cross-template chrome comparison.
- No image assignments to check.
