# Composition Validation Report

Compositions validated: `custom/home.json`, `templates/service.json`.

## Coverage
- CUSTOM pages: 1/1 covered (`/` -> `custom/home.json`)
- Template types: 1/1 covered (`service` -> `templates/service.json`, members `plumbing`, `drain-cleaning`)
- SECONDARY pages: 1 excluded (prose wrapper): Contact `/contact/`. It has no writer unit in `manifest.yaml`, so `_secondary-units.txt` lists no unit_id.

## Component References
- All references valid: YES
- Invalid references: none
- Used: `comp-section-content`, `comp-section-stats`, `comp-section-cta`. All match `^comp-[a-z0-9]+(-[a-z0-9]+)*$`. No `image` variant sections.

## Path Safety
- All paths safe: YES
- Unsafe paths: none (no `media_path`, `image`, or `images[]` values in either composition)

## Structural Validation
- All compositions well-formed: YES
- Issues: none
- `$schema` present on both. Orders sequential (home 1-3, service 1-4). Every section declares exactly one authority branch. `props` on `trust-stats` is a plain object. `bodyBackground: "base"` on home resolves to declared surface `base` in `tokens.yaml`. No section `background`, `images`, or `videos` values.

## Atom Validation
- Templates with atom decomposition: 0/1 (no `content_atoms`; legacy shape mode)
- All-content-body anti-pattern: none (service uses `comp-section-content`, `comp-section-stats`, `comp-section-cta`)
- Invalid atom references: none
- Unregistered roles: none

## Section Shape Declaration and Membership
- Declared shapes: `body-prose`, `list-items`, `stats`, `cta`. All resolve in `section-shape-contract.ts`.
- Gate 4.7 `check-section-shape-membership.js`: `PASS: shape membership`

## Navigation Spec
- Navigation spec present: NO (no `navigation.md` beside the IA deliverable, gate skipped)
- All hrefs valid: N/A
- All dropdown/mega-menu groups non-empty: N/A

## Family Assignment
- Assignment check passed: YES
- Errors: none
- Resolver output: families `service: [drain-cleaning, plumbing]`, custom `[home]`, secondary `[]`, status `[]`

## Canonical Source Coherence
- dataSource sections checked: 0
- All canonical projections valid: YES (none declared)
- Invalid canonical sources: none
- Props-only sections checked: 1 (`service/trust-stats`). `propsOnlyFieldErrors` returned no errors: 2 stats, each with `value` and `label`.

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: YES (none declared)
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 2
- All pages declare at most one geo surface: YES (no geo surface on any page)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 3
- All written sections referenced by a composition: YES
- Orphan sections: none
- `home`: hero, services, cta. `plumbing`: intro, detail, extras, promise, cta. `drain-cleaning`: intro, detail, cta. The conditional `service-extras` section (extras, promise) has both sources absent on `drain-cleaning` and is skipped there.

## Candidate Bindings
- Pages checked: 3 (`home`, `plumbing`, `drain-cleaning`)
- All candidate bindings pass: YES
- Findings: none
- Evidence: none (no EVIDENCE lines emitted)
- Coverage choices: none required (no page has evidence)

## Action Function
- Pages checked: 3 (same pages as Gate 12)
- All action checks pass: YES
- Findings: none
- Delivery unverified: none (no forms wired, no `forms.yaml`)
- Flags: `--business /.spec/shared/business/`, `--phone "(440) 555-0164"`, `--email "hello@spinefixtureplumbing.example"` from `business/info.md`. No `facts/gbp-profiles.yaml` exists, so no office phones joined the allowed set.

## Consistency Warnings
- No image assignments to check.
- `service-extras` renders only on `plumbing` (drain-cleaning carries neither source). The vocabulary manifest lists both template members because the template declares the consumer for both.
- No approved mockup is bound to `custom/home.json` (no `manifest.yaml` under `output_path`), so Gates 12 and 13 ran without `--mockup`.
