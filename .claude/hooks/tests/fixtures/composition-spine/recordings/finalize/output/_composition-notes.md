# Composition Validation Report

Result: HALT at Gate 1. The IA lists Home (`/`) as CUSTOM, and `custom/home.json` does not exist. All other gates pass on `templates/service.json`. They ran read-only so every problem is reported in one pass.

## Coverage
- CUSTOM pages: 0/1 covered
- Missing: `custom/home.json` for Home `/` (IA pageType CUSTOM). HALT.
- Home also has no writer unit in `manifest.yaml`, so the composer has no content to build it from. Route: writer (add the home unit) or planner (reclassify Home in the IA), then the composer.
- Template types: 1/1 covered (`templates/service.json`, members `plumbing`, `drain-cleaning`)
- SECONDARY pages: 1 excluded (contact, prose wrapper). Contact has no writer unit.

## Component References
- All references valid: YES
- Checked: comp-section-content, comp-section-stats, comp-section-cta, comp-header-main, comp-footer-main. All variants `base`.
- Invalid references: none

## Path Safety
- All paths safe: YES
- No `media_path`, `images[]`, or `mediaSource` values in the composition
- Unsafe paths: none

## Structural Validation
- All compositions well-formed: YES
- Order 1-4 sequential. Each section has one content authority: `["intro","detail"]`, `"props"`, `["extras","promise"]`, `"cta"`. No empty or duplicate list entries.
- `props` on trust-stats is a plain object
- Backgrounds `base`, `card`, `elevated` and `bodyBackground: base` resolve to declared surfaces in tokens.yaml
- Issues: none

## Atom Validation
- Templates with atom decomposition: 0/1
- All-content-body anti-pattern: none (content, stats and cta components are used)
- Invalid atom references: none
- Unregistered roles: none

## Section Shapes
- Legacy shapes `body-prose`, `stats`, `body-prose`, `cta` all resolve in section-shape-contract.ts

## Navigation Spec
- Navigation spec present: NO. `navigation.md` is absent beside the IA, so Gate 5 is skipped.
- All hrefs valid: n/a
- All dropdown/mega-menu groups non-empty: n/a

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check` exit 0, families `service: [drain-cleaning, plumbing]`)
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 1 (trust-stats). `propsOnlyFieldErrors` returned no errors: 3 stats, each with value and label.
- All canonical projections valid: YES (none declared)
- Invalid canonical sources: none

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: YES
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (0 geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 2
- All written sections referenced by a composition: YES
- plumbing markers intro, detail, extras, promise, cta are all referenced. drain-cleaning markers intro, detail, cta are all referenced. The conditional service-extras section is skipped on drain-cleaning because both of its sources are absent there.
- Orphan sections: none

## Candidate Bindings
- Pages checked: 2 (plumbing, drain-cleaning)
- All candidate bindings pass: YES (`check-candidate-bindings.js` exit 0)
- Findings: none

## Action Function
- Pages checked: 2
- All action checks pass: YES (exit 0)
- Contact checks skipped: no business profile under `/.spec/shared/business/`, so no `--phone`/`--email`
- Form provenance: no `forms.yaml`. No wired forms, so there are no UNVERIFIED lines.
- Findings: none
- Delivery unverified: none

## Vocabulary Manifest
- Written to `_vocabulary-manifest.json` with rows service-body, trust-stats, service-extras and cta. No source feeds more than one consumer, so there are no shadow rows. service-extras lists only plumbing because its conditional sources are absent on drain-cleaning.

## Consistency Warnings
- None. There is one template, its chrome is header/footer main, and it assigns no images.
