# Composition Validation Report

## Coverage
- CUSTOM pages: 1/1 covered (`home` -> `custom/home.json`)
- Template types: 1/1 covered (`SERVICE` -> `templates/service.json`, members `plumbing`, `drain-cleaning`)
- SECONDARY pages: 1 excluded (prose wrapper): `contact` (`/contact/`). Listed in `_secondary-units.txt`. It has no writer unit in `manifest.yaml`, so no composition and no written file apply.

## Component References
- All references valid: YES
- Invalid references: none
- Components used: `comp-section-content`, `comp-section-stats`, `comp-section-cta`. No `image` variants.

## Path Safety
- All paths safe: YES
- Unsafe paths: none (no `media_path`, `image`, or `images[]` values in either composition)

## Structural Validation
- All compositions well-formed: YES
- Issues: none
- `$schema` present on both files. Section orders 1-3 (home) and 1-4 (service) are sequential.
- Every section declares exactly one authority branch. `trust-stats` is props-only with a plain-object `props`.
- `bodyBackground: "base"` on `home` resolves to declared surface `base` in `tokens.yaml`. No section `background` values. No `videos`.

## Atom Validation
- Templates with atom decomposition: 0/1 (no `content_atoms`; all sections are legacy mode with top-level `shape`)
- All-content-body anti-pattern: none (service uses content, stats and cta components)
- Invalid atom references: none
- Unregistered roles: none

## Section Shape
- Declared roles: `body-prose`, `list-items`, `stats`, `cta`. All resolve in `section-shape-contract.ts`.
- Component shape membership (`check-section-shape-membership.js`): PASS

## Navigation Spec
- Navigation spec present: NO. Gate skipped because no `navigation.md` exists beside the IA file.
- All hrefs valid: N/A
- All dropdown/mega-menu groups non-empty: N/A

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check` exit 0: families `service` = [drain-cleaning, plumbing], custom = [home], secondary = [], status = [])
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (`service/trust-stats`). `propsOnlyFieldErrors` returned no errors: 3 stats, each with `value` and `label`.
- All canonical projections valid: YES (none declared)
- Invalid canonical sources: none

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: YES (none declared)
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 2
- All pages declare at most one geo surface: YES (no geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 3 (`home`, `plumbing`, `drain-cleaning`)
- All written sections referenced by a composition: YES
- Orphan sections: none
- `drain-cleaning` has no `extras` or `promise` markers. Both sources sit on the conditional `service-extras` section and are fully absent, so the section is skipped on that page.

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
- Delivery unverified: none (no form actions; all CTAs link to `/contact/`)
- Contact checks ran with `--phone "(440) 555-0164"` and `--email hello@spinefixtureplumbing.example` from `business/info.md`. `facts/gbp-profiles.yaml` is absent under the business data root, so no office phones joined the allowed set.

## Consistency Warnings
- No image assignments to check.
- Business name differs across sources: writer copy and the home `title` say "Spine Plumbing Co" (Harrison), while `business/info.md` says "Spine Fixture Plumbing" (Fairbrook). No gate covers this. It belongs to the writer, not the composer.
