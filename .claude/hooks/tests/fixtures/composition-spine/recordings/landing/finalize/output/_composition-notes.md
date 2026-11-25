# Composition Validation Report

Blueprint: advertising-landing-page. Offer: offer-a. Composition checked: `custom/landing-page.json` (route `/offer-a`).

## Coverage
- CUSTOM pages: 1/1 covered (`landing-page` -> `custom/landing-page.json`)
- Template types: 0/0 covered
- SECONDARY pages: 2 excluded (prose wrapper): `disclaimer`, `privacy-policy`

## Component References
- All references valid: YES
- Components used: `comp-hero-home`, `comp-section-content`, `comp-section-cta`. All are keys in `_component-map.json` and match the `comp-*` kebab-case pattern.
- Image variant sections: none
- Invalid references: none

## Path Safety
- All paths safe: YES
- No `media_path`, `image`, or `images[]` values present
- Unsafe paths: none

## Structural Validation
- All compositions well-formed: YES
- `$schema` is `composition-v1`. Sections non-empty (9), `order` 1-9 with no gaps, every section has `component`.
- Content authority: every section declares exactly one single writer source (`content_source`). No `dataSource`, no `"props"` marker, no lists.
- `props`, `images`, `videos`: not present
- Backgrounds: `bodyBackground: canvas`, section backgrounds `paper`, `ink`, `hero`, or `""` (inherit). All declared in `tokens.yaml` `semantic.colors.light.surface`.
- Issues: none

## Section Shapes
- Shape declaration (Gate 4.6): every section declares `shape` (`hero`, `body-prose`, `cta`), all in the shared vocabulary
- Component shape membership (Gate 4.7): `check-section-shape-membership.js` -> `PASS: shape membership`

## Atom Validation
- Templates with atom decomposition: 0/0 (no template compositions)
- All-content-body anti-pattern: n/a
- Invalid atom references: none
- Unregistered roles: none

## Navigation Spec
- Navigation spec present: NO (no IA `navigation.md` on the landing blueprint; gate skipped)
- All hrefs valid: n/a
- All dropdown/mega-menu groups non-empty: n/a

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check --landing-census`, exit 0)
- Result: `custom: [landing-page]`, `secondary: [disclaimer, privacy-policy]`, `families: {}`, `status: []`
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 0
- All canonical projections valid: YES (none present)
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
- Written pages checked: 1 (`landing-page.md`)
- The landing copy carries no `<!-- section: id -->` markers. The census (`read-landing-census.ts`) supplies 9 sections: Hero, Problem, Solution, Benefits, Mechanism, Proof, Form (CTA), FAQ (objections), Final CTA.
- All written sections referenced by a composition: YES. The 9 composition sources (`hero`, `problem`, `solution`, `benefits`, `mechanism`, `proof`, `form`, `faq`, `final-cta`) map one-to-one to the census sections, and every source and slice ref resolved in Gate 12.
- Orphan sections: none

## Candidate Bindings
- Pages checked: 1 (`landing-page`)
- Command: `check-candidate-bindings.js <composition> <landing_copy_path> <component_map> <output_path> - --landing-census <landing_copy_path> --offer-slug offer-a` (no `--mockup`: unit `mockup_path` is null; no `--component-root`: all map entries are `needs-creation`)
- All candidate bindings pass: YES (exit 0)
- Findings: none
- Evidence: none (no EVIDENCE lines printed)
- Coverage choices: none required (no page with evidence)

## Action Function
- Pages checked: 1 (same as Gate 12)
- Command adds `--business /.spec/shared/business/`. No `--phone` or `--email`: neither the landing copy nor `business/info.md` carries a phone number or email, and `facts/gbp-profiles.yaml` is absent. No `--forms-config`: no `forms.yaml` exists.
- All action checks pass: YES (exit 0)
- Findings: none
- Delivery unverified:
  - `UNVERIFIED offer-a form delivery-unverified /offer-a`

## Consistency Warnings
- No image assignments, so no semantic image mismatches.
- The form action is a self-post literal `/offer-a` with no provider or `forms.yaml` entry. Delivery is unproven and must be wired at the form-integration stage.
- The component map has no FAQ, steps, feature-grid, or testimonial component. `benefits`, `mechanism`, `proof`, and `faq` render through `comp-section-content` as prose (recorded in each section rationale).
