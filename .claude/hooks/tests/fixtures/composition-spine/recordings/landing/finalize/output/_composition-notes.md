# Composition Validation Report

Blueprint `advertising-landing-page`, offer `offer-a`. One composition checked: `custom/landing-page.json` (route `/offer-a`, 10 sections).

## Coverage
- CUSTOM pages: 1/1 covered (`landing-page` -> `custom/landing-page.json`)
- Template types: 0/0 covered
- SECONDARY pages: 2 excluded (prose wrapper): `disclaimer`, `privacy-policy`

## Component References
- All references valid: YES
- Invalid references: none
- Components used: `comp-hero-home`, `comp-section-content`, `comp-section-stats`, `comp-section-form`, `comp-section-cta`. All match the `comp-*` regex. No section uses `variant: image`.

## Path Safety
- All paths safe: YES
- Unsafe paths: none (the composition carries no `media_path`, `image`, `images[]` or `mediaSource`)

## Structural Validation
- All compositions well-formed: YES
- Issues: none
- `$schema` is `composition-v1`. Orders run 1 to 10 with no gaps. Every section has `component` and exactly one authority (`content_source`, single writer ID). No `props`, `images`, `videos` or `mediaSource` fields.
- Backgrounds: `bodyBackground: canvas`, section backgrounds `paper` and `ink` all resolve to declared tokens.yaml backgrounds (`canvas`, `paper`, `ink`, `hero`). The stats section uses `component_owned` (`comp-section-stats` / `banded`). Empty strings inherit.

## Atom Validation
- Templates with atom decomposition: 0/0 (no template compositions)
- All-content-body anti-pattern: none
- Invalid atom references: none
- Unregistered roles: none

## Section Shape Declaration
- Legacy non-atom sections: 10/10 declare `shape`
- Roles used: `hero`, `body-prose`, `stats`, `cta`. All resolve in `section-shape-contract.ts`.
- The form section declares `shape: cta`, so the map's `consumes_shape: [form]` (not a public role) does not trigger `SECTION_SHAPE_UNDECLARED`.

## Navigation Spec
- Navigation spec present: NO (no IA `navigation.md` on this blueprint; gate skipped)
- All hrefs valid: N/A
- All dropdown/mega-menu groups non-empty: N/A

## Family Assignment
- Assignment check passed: YES (`family-membership.ts check --landing-census ... --offer-slug offer-a`, exit 0)
- Result: families `{}`, custom `[landing-page]`, secondary `[disclaimer, privacy-policy]`
- Errors: none

## Canonical Source Coherence
- dataSource sections checked: 0
- Props-only sections checked: 0
- All canonical projections valid: YES (none declared)
- Invalid canonical sources: none

## Canonical Section Coherence
- canonical local-business sections checked: 0
- All canonical section data valid: YES (no client-gallery, service-area-grid or `propsSource`)
- Invalid canonical sections: none

## Composition Structure
- Compositions checked: 1
- All pages declare at most one geo surface: YES (0 geo surfaces)
- Violations: none

## Orphan Section Coverage
- Written pages checked: 1 (`landing-page.md`)
- All written sections referenced by a composition: YES
- Orphan sections: none
- The landing copy carries no `<!-- section: id -->` markers. The census (`read-landing-census.ts`, exit 0) is the section authority: its 9 sections (Hero, Problem, Solution, Benefits, Mechanism, Proof, Form (CTA), FAQ (objections), Final CTA) map 1:1 to the 9 declared sources `hero, problem, solution, benefits, mechanism, proof, form, faq, final-cta`. No declared source lacks a census section.

## Candidate Bindings
- Pages checked: 1 (`landing-page` on `/offer-a`)
- All candidate bindings pass: YES (`check-candidate-bindings.js ... - --landing-census ... --offer-slug offer-a`, exit 0)
- Findings: none
- No `--component-root` passed: every map entry is `needs-creation`, so no `astroComponent` is read.

## Action Function
- Pages checked: 1 (same as Gate 12)
- All action checks pass: YES (exit 0)
- Findings: none
- Delivery unverified: `UNVERIFIED offer-a form delivery-unverified /offer-a`
- Contact checks skipped: no business profile exists under `/.spec/shared/business/`, so no `--phone`/`--email` was passed.
- Form provenance skipped: no `forms.yaml` exists, so no `--forms-config`/`--intake-root` was passed. The form action is a self-post to `/offer-a` with delivery unproven.
- No mockup was bound (`mockup_path: null` in manifest.yaml).

## Vocabulary Manifest
- Written: `_vocabulary-manifest.json` (version 2, 10 consumer rows)
- The `proof` source feeds two consumers (`proof`, `proof-stats`). The source-keyed shadow row and the `proof` consumer row share the key `proof`, so the row carries both `canonicalDataKey: proof` and `consumerCountByPage: {landing-page: 2}`.

## Consistency Warnings
- WARN: manifest key collision on `proof` (consumer ID equals its shared source ID). Merged into one row as described above. Non-blocking.
- WARN: form delivery is UNVERIFIED and no business contact source exists to check phone/email.
- WARN: the component map has no FAQ, features, steps or testimonial components. `faq`, `benefits`, `mechanism` and the proof testimonials render as prose through `comp-section-content`.
- No chrome consistency check applies (no templates). No image assignments to check.
