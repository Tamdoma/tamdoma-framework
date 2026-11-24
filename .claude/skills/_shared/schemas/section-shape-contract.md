# Section Shape Contract

This shared contract binds writer markdown patterns, composition roles, extractor projections, and component props to the same public section role vocabulary.

## Vocabulary

| role | shape_kind | fields | required_fields | writer_pattern | extractor_projection | component_props | allows_absent_when |
|---|---|---|---|---|---|---|---|
| `body-prose` | `paragraphs` | `heading`, `body`, `blocks[].heading`, `blocks[].content`, `blocks[].shape` | `[]` | H3 plus plain paragraphs | Project narrative paragraphs into blocks with shape `"paragraphs"`. | `heading`, `body`, `blocks` | conditional composition section is absent |
| `list-items` | `bullets` | `items[].title`, `items[].description`, `blocks[].shape` | `[]` | H3 plus unordered list | Project list items into item records with shape `"bullets"`. | `items`, `blocks` | conditional composition section is absent |
| `callout` | `quote-attribution` | `quote`, `attribution`, `blocks[].shape` | `[]` | blockquote plus attribution | Project blockquote content into quote and attribution fields. | `quote`, `attribution`, `blocks` | conditional composition section is absent |
| `section-intro` | `paragraphs` | `heading`, `body`, `blocks[].content`, `blocks[].shape` | `[]` | H3 plus short introductory paragraphs | Project intro copy into heading and body fields. | `heading`, `body`, `blocks` | conditional composition section is absent |
| `faq` | `qa-pairs` | `heading`, `items[].question`, `items[].answer`, `blocks[].shape` | `[]` | H3 question plus answer paragraph | Project the section heading into heading; project question headings and following paragraphs into QA pairs. | `heading`, `items`, `blocks` | conditional composition section is absent |
| `stats` | `card-grid` | `stats[].value`, `stats[].label`, `blocks[].shape` | `stats` | markdown table | Project table rows into stat cards. | `stats`, `blocks` | conditional composition section is absent |
| `process-steps` | `process-steps` | `steps[].step`, `steps[].title`, `steps[].description`, `blocks[].shape` | `[]` | H3 plus numbered ordered list | Project ordered steps into step records. | `steps`, `blocks` | conditional composition section is absent |
| `cta` | `cards` | `headline`, `body`, `ctaText`, `ctaHref`, `blocks[].shape` | `ctaText`, `ctaHref` | H3 plus card-shaped paragraph with CTA line | Project CTA copy into headline, body, and CTA fields. | `headline`, `body`, `ctaText`, `ctaHref`, `blocks` | conditional composition section is absent |
| `related-links` | `bullets` | `links[].label`, `links[].href`, `blocks[].shape` | `links` | H3 plus unordered list of links | Project linked list items into link records. | `links`, `blocks` | conditional composition section is absent |
| `child-listing` | `card-grid` | `items[].title`, `items[].href`, `items[].description`, `disclaimer`, `blocks[].shape` | `items` | markdown table or repeated card-shaped H3 groups | Project child page rows into listing cards. | `items`, `disclaimer`, `blocks` | conditional composition section is absent |
| `client-gallery` | `cards` | `images[].slot`, `images[].media_path`, `items[].title`, `items[].description`, `blocks[].content`, `disclaimer`, `blocks[].shape` | `[]` | H3 plus card-shaped project summaries | Project gallery framing and composition images into gallery cards. | `images`, `items`, `disclaimer`, `blocks` | absent when the pool holds no client photo |
| `service-area-grid` | `card-grid` | `items[].county`, `items[].links`, `blocks[].shape` | `[]` | canonical dataSource projection plus markdown table framing | Project canonical county-grouped-cities rows into card-grid data. | `items`, `eyebrow`, `headline`, `subhead`, `blocks` | canonical projection is conditional and absent |
| `hero` | `paragraphs` | `eyebrow`, `heading`, `subheadline`, `body`, `ctaText`, `ctaHref`, `blocks[].shape` | `heading`, `eyebrow`, `subheadline` | H1 plus value-prop prose with optional CTA or stats | Project hero H1 into heading; project the first post-H1 paragraph into subheadline; project remaining paragraphs into body and blocks; project a trailing CTA line into ctaText and ctaHref. eyebrow is satisfied from composition props — writer markdown carries no eyebrow line. | `eyebrow`, `heading`, `subheadline`, `body`, `ctaText`, `ctaHref`, `blocks` | conditional composition section is absent |

### Field Roles

Every path in an entry's `fields` carries exactly one `field_roles` value. The map is keyed exactly by `fields` — no missing key, no extra key. The shared loader (`loadSectionShapeContract` in `dev-build-astro/scripts/lib/composition/section-contract.js`) throws at load time when a `fields` path has no role, when a role is outside the vocabulary, or when `field_roles` declares a key absent from `fields`.

| role | meaning | declared paths |
|---|---|---|
| `copy` | expected visible copy | every path not listed below |
| `link` | link target binding | `cta.ctaHref`, `related-links.links[].href`, `child-listing.items[].href`, `service-area-grid.items[].links` |
| `asset` | media and image metadata | `client-gallery.images[].slot`, `client-gallery.images[].media_path` |
| `structure` | non-copy storage or envelope field | `blocks[].shape` on every role |

`FIELD_ROLES_BY_ROLE` (`Map<role, Map<path, role>>`) exposes the same map from that module.

## Field-Type Purity

Narrative fields carry narrative copy only. Legal, privacy, or compliance disclaimer text never belongs in a narrative string field (`body`, `blocks[].content`, `items[].description`, card summaries); its only sanctioned home is the optional `disclaimer` field on a role that declares it (`client-gallery`, `child-listing`). The build gate (`validateSectionContentPurity` in `dev-build-astro/scripts/lib/composition/section-contract.js`) HALTs with `SECTION_DISCLAIMER_IN_NARRATIVE` when a registered narrative field entry is a fully-parenthesized whole entry or contains a framework-owned disclaimer phrase.

New narrative roles must register their narrative string paths in `NARRATIVE_FIELD_PATHS_BY_ROLE` (same module) when they are added to this vocabulary; the purity walk covers registered paths only, and a load-time assertion verifies every registered path exists in its role's declared `fields`.

**Paragraph-role eligibility verdict:** `disclaimer` is deliberately not added to `body-prose` or `section-intro`. Both declare `component_props: ['heading', 'body', 'blocks']` — a whole-section prose lane with no per-entry card/item projection — so a `disclaimer` prop would be declared vocabulary no prose layout consumes, the exact unconsumed-prop failure the `fields`+`component_props` pairing rule prevents. The sanctioned homes work because `client-gallery` and `child-listing` components render per-entry slots where a distinct disclaimer line has a visual position.

## Discriminated Union Pattern

```ts
type SectionBlock =
  | { shape: 'paragraphs'; heading?: string; content: string }
  | { shape: 'bullets'; heading?: string; items: Array<{ title: string; description: string }> }
  | { shape: 'qa-pairs'; items: Array<{ question: string; answer: string }> }
  | { shape: 'card-grid'; items: Array<Record<string, string>> }
  | { shape: 'cards'; items: Array<Record<string, string>> }
  | { shape: 'quote-attribution'; quote: string; attribution: string }
  | { shape: 'process-steps'; steps: Array<{ step: number; title: string; description: string }> };
```

## Required-Field Enforcement

A `required_fields[]` entry on a role gates a present unbound section on both lanes (sections carrying a binding check `binding.shown` instead):

- **Writer lane**: content-extraction Step 3c HALTs with `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` after the composition-override merge, and `verify-composition-coverage.js` re-checks the same rule at build time through `validateRequiredSectionFields`.
- **Canonical lane**: sections bound through `dataSource` skip required-field validation; their gate is generation-time (`CANONICAL_VARIANT_UNKNOWN` / `CANONICAL_DATASET_EMPTY` in content-extraction Step 2.6) plus the build-time consumed-dataset check — the generated dataset file must parse to a non-empty top-level JSON array.

Enforcement is empty-vs-populated only, on top-level fields. Arrays flatten element-wise during normalization, so a required array field is empty exactly when it is `[]`; per-item field vocabulary is out of scope. Conditional absence (`allows_absent_when`) keeps its INFO-skip path — a present-but-empty section is the only HALT case. Enforcement blocks from day one; there is no WARN variant or migration window.

For `hero`, the H1, display line, supporting text, and CTA line are writer-bound; a missing writer line is reported, never filled from composition `props`. `eyebrow` stays a legal composition prop.

Composition `props` cannot satisfy a dataSource-owned defining prop. For `related-links`, `links` is owned by the `related-page-routes` canonical projection, and `props.links` is a build violation on writer-bound and dataSource-bound sections alike. Writer-owned framing props (for example `eyebrow`, `headline`, `subhead` on `service-area-grid`) remain legal. A props editorial-override lane (approved literal `links` values supplied via composition `props`) was considered and deferred; any future version must be an explicit allowlist decision, not a relaxation of the ownership rule.

### Audit Verdicts (required-field audit)

| role | verdict | `required_fields` shipped | fixture evidence |
|---|---|---|---|
| `related-links` | fixed | `links` | `pass-custom-related-links-populated` / `fail-custom-related-links-empty` / `pass-custom-related-links-conditional-absent` |
| `cta` | fixed | `ctaText`, `ctaHref` | `pass-custom-cta-populated` / `fail-custom-cta-empty` |
| `stats` | fixed | `stats` | `pass-custom-stats-populated` / `fail-custom-stats-empty` |
| `child-listing` | fixed | `items` | `pass-custom-child-listing-populated` / `fail-custom-child-listing-empty` |
| `hero` | fixed | `heading`, `eyebrow`, `subheadline` | `pass-custom-hero-complete` / `fail-custom-hero-empty` / `fail-custom-hero-eyebrow-empty` / `fail-custom-hero-subheadline-empty` / `pass-template-hero-complete` |
| all other roles | covered-with-evidence | `[]` | audit found no present-but-empty failure mode requiring a promotion; no contract diff |

No promotion was overturned: every empty-HALT fixture was constructible as a shape-conformant `[]` (or empty-string) top-level value reaching `SECTION_FIELD_EMPTY` in the build verifier. Residual for `stats`: at extraction time an empty markdown table may trip `SECTION_SHAPE_MISMATCH` before `SECTION_FIELD_EMPTY`; either path HALTs, and the fixture pair proves the build-lane gate.

## Migration Notes

Composition files declare public roles, not internal shape names. Atom mode binds roles at `content_atoms[].role`; legacy non-atom mode binds the whole section at `shape: "<role>"`.

Extractor fallback `prose` is translated to the canonical `body-prose` role before shape cross-checking. Public framework surfaces should use `body-prose`.

A canonical `dataSource` projection from `_vocabulary-manifest.json` that lands on a content-rendering `comp-section-*` or `comp-block-*` MUST still declare `consumes_shape` against a public role. The projection maps to or registers a role. Non-content-rendering receivers such as navigation and atom layout components are exempt; there is no blanket canonical-only bypass.

`componentRequiresShape(componentId, entry)` in `section-shape-contract.ts` is the one declaration rule deciding whether a component-map entry must carry `consumes_shape`: every consumer calls it instead of keeping a private copy. An entry in a `SHAPE_OPTIONAL_CATEGORIES` category is exempt; otherwise any signal (a `comp-section-`/`comp-block-` prefix, `content_rendering`, `source: 'content'`, a `contentArea`, or an existing `consumes_shape` array) makes the declaration required.
