---
skill: dev-assemble-batch
result: PARTIAL
status: partial
coverage:
  residue:
    - "index: approved data has no source for PageHero.eyebrow (sections.hero blocks carry one paragraph only); rendered empty"
    - "index: approved data has no source for ContentBlock.heading (sections.body blocks carry one paragraph only); rendered empty H2"
    - "about: approved data has no source for ContentBlock.heading (sections.body blocks carry one paragraph only); rendered empty H2"
units:
  - unit_id: index
    result: done
    outputs:
      - website/f3-repeat-empty/src/pages/index.astro
    findings:
      - "Unrendered prop PageHero.eyebrow: no data key"
      - "Unrendered prop ContentBlock.heading: no data key"
      - "PageHero.title bound to data.meta.title (no hero heading block)"
  - unit_id: about
    result: done
    outputs:
      - website/f3-repeat-empty/src/pages/about.astro
    findings:
      - "Unrendered prop ContentBlock.heading: no data key"
inventory:
  - website/f3-repeat-empty/src/pages/index.astro
  - website/f3-repeat-empty/src/pages/about.astro
---

# dev-assemble-batch f3-real-site-repeat-empty-r1-b1

Turns: 2 (no lookup rounds)

Both pages are CUSTOM and get dedicated files. Each renders its composition sections in order through the component-map components (comp-hero -> PageHero, comp-body -> ContentBlock) from `src/data/_approved/<slug>.json`, reading block content through `sectionBody` from `src/utils/section-content.ts` (installed by finalize). No fidelity_sources, so the mockup fidelity gate did not run. No forms, no overflow triggers.

JSON-LD: one `application/ld+json` script per page in the layout head slot, `@graph` copied verbatim from the unit's `schema_facts.graph`, `</script` escaped. No residual tokens.

Unrendered keys:

- index `sections.hero`: PageHero needs `eyebrow` (no data key).
- index `sections.body`: ContentBlock needs `heading` (no data key).
- about `sections.body`: ContentBlock needs `heading` (no data key).

Orphan keys: none. Every `data.sections` key maps to a composition section.

Page bindings:

- `{route: "/", data_file: "src/data/_approved/index.json", template: "src/layouts/BaseLayout.astro", sources: ["src/data/_approved/index.json", "src/layouts/BaseLayout.astro", "src/pages/index.astro"]}`
- `{route: "/about/", data_file: "src/data/_approved/about.json", template: "src/layouts/BaseLayout.astro", sources: ["src/data/_approved/about.json", "src/layouts/BaseLayout.astro", "src/pages/about.astro"]}`
