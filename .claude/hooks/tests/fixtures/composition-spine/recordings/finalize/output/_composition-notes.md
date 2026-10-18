# Composition Validation Report

Inputs: `templates/service.json`, `custom/home.json`, `_component-map.json`, IA `architecture/ia/spine.md`, writer manifest `writing/pages/spine/manifest.yaml`, tokens `systems/spine/tokens.yaml`, component root `components/spine/component-library/`.

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check` exit 0, `--secondary _secondary-units.txt`)
- Resolver output: families `service` = [drain-cleaning, plumbing], custom = [home], secondary = []
- Errors: none

## Coverage
- CUSTOM pages: 1/1 covered (home -> `custom/home.json`)
- Template types: 1/1 covered (SERVICE -> `templates/service.json`)
- SECONDARY pages: 1 excluded (contact, prose wrapper, no composition file, no writer unit)

## Component References
- All references valid: YES
- Checked: comp-section-content, comp-section-stats, comp-section-cta, comp-header-main, comp-footer-main (all in map, all match the `comp-*` kebab pattern)
- Image-variant sections: none
- Invalid references: none

## Path Safety
- All paths safe: YES
- No `media_path`, `image`, `images[]` or `mediaSource` values in either composition
- Unsafe paths: none

## Structural Validation
- All compositions well-formed: YES
- `$schema` present on both files, sections non-empty, `order` sequential (service 1-4, home 1-3)
- Content authority: one branch per section. Writer lists service-body [intro, detail], service-extras [extras, promise]; props-only trust-stats; single sources cta, hero, services
- Backgrounds: `base`, `card`, `elevated` and `bodyBackground: base` all resolve to declared surfaces in tokens.yaml. Home sections inherit (no `background`)
- `props` on trust-stats is a plain object. No `images`, `videos` or `mediaSource`
- Issues: none

## Atom Validation
- Templates with atom decomposition: 0/1 (SERVICE uses legacy mode with top-level `shape`)
- All-content-body anti-pattern: none (SERVICE uses content, stats and cta components)
- Invalid atom references: none
- Unregistered roles: none

## Section Shape Declaration
- Declared roles: body-prose, stats, body-prose, cta (service). body-prose, list-items, cta (home)
- All roles resolve to `section-shape-contract.ts`: YES

## Navigation Spec
- Navigation spec present: NO. `navigation.md` is absent beside the IA, so Gate 5 was skipped
- All hrefs valid: n/a
- All dropdown/mega-menu groups non-empty: n/a

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (service/trust-stats). `propsOnlyFieldErrors` returned no errors: 3 stats, each with `value` and `label`
- All canonical projections valid: YES (none declared)
- Invalid canonical sources: none

## Canonical Section Coherence
- canonical local-business sections checked: 0 (no client-gallery or service-area-grid sections, no `propsSource`)
- All canonical section data valid: YES
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 2
- All pages declare at most one geo surface: YES (zero geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 3 (home, plumbing, drain-cleaning)
- All written sections referenced by a composition: YES
- plumbing: intro, detail, extras, promise, cta all referenced
- drain-cleaning: intro, detail, cta referenced. Conditional service-extras skipped because extras and promise are both absent
- home: hero, services, cta referenced
- Orphan sections: none

## Candidate Bindings
- Pages checked: 3 (plumbing, drain-cleaning, home)
- All candidate bindings pass: YES (`check-candidate-bindings.js` exit 0 on both files, asset root = repo root, `--component-root` bound, no `--mockup` because no compositions `manifest.yaml` binds a mockup)
- Findings: none

## Action Function
- Pages checked: 3 (same as Gate 12)
- All action checks pass: YES (exit 0 on both files)
- Contact checks skipped: no business profile exists under `/.spec/shared/business/`, so `--phone` and `--email` were not passed
- Form provenance: no `forms.yaml` exists and no wired form actions were found
- Findings: none
- Delivery unverified: none

## Vocabulary Manifest
- Written: `_vocabulary-manifest.json` (version 2, 6 consumer rows: service-body, trust-stats, service-extras, cta, hero, services)
- Shadow rows: none (no writer source feeds more than one consumer on a page)

## Consistency Warnings
- None. One template type, so chrome is consistent. No image assignments to check
