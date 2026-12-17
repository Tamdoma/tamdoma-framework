---
version: "1.0.0"
skill: design-create-compositions
purpose: JSON schemas and validation rules for composition files
---

# Composition Contracts

## Composition JSON Schema (composition-v1)

Used for CUSTOM pages — each page gets a bespoke composition.

```json
{
  "$schema": "composition-v1",
  "page": "/url-path",
  "pageType": "CUSTOM",
  "title": "Page Title",
  "bodyBackground": "base",
  "svgSymbols": ["leaf-1", "petal-cluster"],
  "globalDecorations": ["linen-texture-overlay"],
  "sections": [
    {
      "order": 1,
      "component": "comp-section-{root}",
      "variant": "base | image",
      "rationale": "Why this component was chosen for this section",
      "content_source": "section-id",
      "shape": "hero",
      "image": {
        "slot": "hero | inline | background",
        "suggestion": "Description of ideal image",
        "media_path": "/.spec/shared/business/media/photos/[path]"
      },
      "props": {
        "headingLine1": "Approved mockup prop value",
        "locationLabel": "Approved mockup prop value"
      },
      "images": [
        {
          "slot": "card-1",
          "media_path": "/.spec/shared/business/media/photos/[path]"
        }
      ],
      "videos": [
        {
          "slot": "hero-loop",
          "use_id": "homepage-hero-loop"
        }
      ],
      "background": "undefined | \"\" | \"<declared-name>\" | { \"component_owned\": { \"component\": \"<comp-*>\", \"variant\": \"<variant>\" } }",
      "decorations": ["accent-line-left", "gradient-overlay", ...],
      "wrapper": "grid-3col | carousel | null"
    }
  ]
}
```

### Required Fields (page-level)
- `$schema`: Must be `"composition-v1"`
- `page`: URL path for this page
- `pageType`: Must be `"CUSTOM"`
- `title`: Human-readable page title
- `sections`: Ordered array of section entries

### Optional Fields (page-level)
- `bodyBackground`: One declared background name for the page body/outermost wrapper; must match a background the design system declares (emitted as `bg-surface-<name>`)
- `svgSymbols`: SVG symbol IDs to include in the page's `<svg>` sprite block
- `globalDecorations`: Page-level decorative elements (texture overlays, grain filters)

### Required Fields (per section)
- `order`: Sequential integer (1, 2, 3, ...)
- `component`: Valid `comp-*` ID from `_component-map.json`
- `variant`: `base` or `image` (must match component capability)
- `content_source` or `dataSource`: Exactly one content authority. `content_source` takes a writer section ID, an ordered non-empty list of writer section IDs, or the literal `"props"`; `dataSource` references a canonical framework inventory.
- `shape`: Public role token from `.claude/skills/_shared/schemas/section-shape-contract.ts` for legacy non-atom mode content-rendering sections.
- `binding`: Candidate content binding — see "Candidate Binding (`binding`)" below. Required on every content-area section.

### Optional Fields (per section)
- `rationale`: Design reasoning (strongly recommended)
- `dataSource`: Canonical inventory binding with `{ "kind": "canonical", "source": "navigation-spec-v1", "projection": "county-grouped-cities", "variant": "default" }`. Use instead of `content_source` when the section renders navigation-resident inventories. Production projections are the registry rows in `.claude/docs/canonical-data-sources.md`: `county-grouped-cities`, `service-family-routes`, `location-family-routes`, and `related-page-routes`. `variant` is optional (absent means `default`) except for `related-page-routes`, which requires an explicit per-consuming-page `--<page-route-slug>` variant.
- `image`: Image assignment object (only for `variant: image`)
- `props`: Free-form JSON object of component-facing prop decisions. Each key is a component prop name; each value is the approved literal value. Present when `mockup_path` provided visual decisions. Stores explicit approved decisions - omission means "no prop decision was extracted," not "the default is confirmed correct." `props` keys are component prop names (for example `headingLine1`, `locationLabel`), not section IDs.
- `images`: Array of slot-addressable image assignments for multi-image sections. Each entry uses `{ slot, media_path, alt }` with `alt` required; on `template-composition-v1` sections an entry may instead carry `{ slot, by_page: { "<unit_id>": { media_path, alt } } }` naming a per-member image — every key is a `pages[]` member unit ID and each member value requires both `media_path` and `alt`. When absent, fall back to legacy `image`.
- `videos`: Array of slot-addressable video placements for sections carrying video. Each entry uses `{ slot, use_id }` where `use_id` names a declared use in the project's `video-uses.json`/`video-map.json`. `use_id` is an identifier, not a path — no Gate-3 path-safety scan applies to it. Video uses never appear in `images[]`.
- `background`: `undefined | "" | "<declared-name>" | { "component_owned": { "component": "<comp-*>", "variant": "<variant>" } }`. Omitted or empty string inherits the page surface. A string must name a background the design system declares; the build emits `bg-surface-<name>` (legacy `bg-surface-base|card|elevated` values resolve by name match to declared backgrounds `base|card|elevated`; an unmatched string is a validation error). `component_owned` records the painting component and variant; the build adds no background. Do not use raw palette, image, or gradient classes as the contrast carrier; an image/gradient decoration needs a deterministic scrim beneath text.
- `decorations`: Array of decoration identifiers
- `wrapper`: Layout wrapper pattern (e.g., `"grid-3col"`, `"carousel"`, `null` for none)
- `overflow`: Boolean — controls overflow behavior for this section. Trigger precedence: `false` forces overflow off (no overflow regardless of content length); `true` forces overflow on (always overflow regardless of content length); when omitted, overflow activates automatically if content exceeds `contentArea.maxParagraphs`. When overflow is active, the dev skill applies the resolved strategy (see `overflowStrategy`).
- `overflowStrategy`: String — override of the component's default overflow strategy for this specific page/section (e.g., `"accordion"` instead of `"subsection"`). Resolution: this field takes precedence over `contentArea.overflowStrategies[0]`, which takes precedence over the default `"subsection"`.
- `consumer`: Optional kebab-case consumer ID, unique per page (per template type for template compositions). Required on sections listing more than one writer source and on props-only sections; for a single-source section the bare source ID is the default consumer ID. The consumer ID is the section entry's data key: the `consumer` field when present, else the bare source ID, unique on a page. Where several sections share one source, their binding refs pick each section's slices; no data key is derived from an eyebrow or heading prop, and two sections resolving to one consumer ID collide.

## Template Composition JSON Schema (template-composition-v1)

Used for named template types — shared structure for all pages of that type.

```json
{
  "$schema": "template-composition-v1",
  "templateType": "SERVICE",
  "pageCount": 8,
  "bodyBackground": "base",
  "svgSymbols": [],
  "globalDecorations": [],
  "pages": ["plumbing-services", "electrical-services", "hvac-services"],
  "contentArea": {
    "sections": [
      {
        "order": 1,
        "component": "comp-hero",
        "variant": "image",
        "content_mapping": "hero",
        "shape": "hero",
        "rationale": "Service pages need a strong hero with contextual imagery",
        "image": {
          "slot": "hero",
          "suggestion": "service-specific photo"
        },
        "decorations": [],
        "wrapper": null,
        "conditional": false
      },
      {
        "order": 2,
        "component": "comp-section-specialty-body",
        "variant": "base",
        "content_mapping": "specialty-body",
        "rationale": "Wrapper shell for specialty content with atomized inner blocks",
        "content_atoms": [
          { "role": "section-intro", "atom": "comp-block-section-label", "condition": "always" },
          { "role": "section-intro", "atom": "comp-block-section-heading", "condition": "always" },
          { "role": "body-prose", "atom": "comp-section-content-body", "condition": "always" },
          { "role": "callout", "atom": "comp-block-callout-box", "condition": "when_present" }
        ],
        "background": { "component_owned": { "component": "comp-section-specialty-body", "variant": "base" } },
        "decorations": [],
        "wrapper": null,
        "conditional": false
      },
      {
        "order": 3,
        "component": "comp-section-service-area-grid",
        "variant": "base",
        "dataSource": {
          "kind": "canonical",
          "source": "navigation-spec-v1",
          "projection": "county-grouped-cities",
          "variant": "default"
        },
        "rationale": "The section renders the IA-owned city inventory with writer-owned framing resolved from the unit spec",
        "background": "elevated",
        "decorations": [],
        "wrapper": null,
        "conditional": false
      }
    ]
  }
}
```

### Required Fields (template-level)
- `$schema`: Must be `"template-composition-v1"`
- `templateType`: Named template type (e.g., `"SERVICE"`, `"LOCATION"`)
- `pageCount`: Number of pages using this template
- `pages`: Array of writer `units[].unit_id` values that use this template composition — the authoritative family membership joined on the writer manifest, copied from the planner's `members` list. Entries are writer unit IDs, not arbitrary slugs
- `contentArea`: Content area with ordered sections

### Optional Fields (template-level)
- `bodyBackground`: Exactly one declared background name for the page body/outermost wrapper; must match a background the design system declares (emitted as `bg-surface-<name>`)
- `svgSymbols`: SVG symbol IDs to include in the page's `<svg>` sprite block
- `globalDecorations`: Page-level decorative elements (texture overlays, grain filters)

### Content Area Section Fields
- Same as composition-v1 section fields, plus:
- `content_mapping` or `dataSource`: Exactly one content authority. `content_mapping` takes a writer section ID, an ordered non-empty list of writer section IDs, or the literal `"props"`; `dataSource` binds a canonical framework inventory. `dataSource.variant` is optional; absent means `default` — except for `related-page-routes`, where the per-consuming-page `--<page-route-slug>` variant is mandatory.
- `content_atoms`: Optional array of atom entries for sub-section rendering. When present, the section-level `component` becomes a wrapper shell and atoms render as children inside it. When absent, `component` renders everything as before. Each entry: `{role: string, atom: string, condition: "always" | "when_present"}`. Exactly one component ID per `atom` value.
- `conditional`: Boolean — whether this section only appears when content exists for it
- `wrapper`: Layout wrapper pattern (e.g., `"grid-3col"`, `"carousel"`, `null` for none)
- `binding`: Candidate content binding per "Candidate Binding (`binding`)" above; required on every content-area section. On a template section its `shown` list applies to every `pages[]` member.

### Canonical Role Vocabulary

Required `content_atoms[].role` and legacy section `shape` values must match the shared vocabulary at `.claude/skills/_shared/schemas/section-shape-contract.ts`.

Current public role tokens:
- `body-prose`
- `list-items`
- `testimonials`
- `office-directory`
- `tv-appearances`
- `callout`
- `section-intro`
- `faq`
- `stats`
- `process-steps`
- `cta`
- `related-links`
- `child-listing`
- `client-gallery`
- `service-area-grid`
- `hero`

Internal shape names such as `paragraphs`, `bullets`, and `cards` are `shape_kind` values inside the shared vocabulary. They are not public role tokens.

### Wrapper/Child Ownership Contract

| Surface | Responsibility |
|---------|----------------|
| Wrapper (`component`) | Renders once as the section shell and owns spacing, background, decorations, and insertion point. In atom mode it does **not** consume the section's items directly. |
| Atoms (`content_atoms[]`) | Render inside the wrapper in composition array order. Each atom consumes the items whose `shape` matches its `role`. |
| Legacy mode | When `content_atoms` is absent, the section `component` renders the full section exactly as before. |

## Candidate Binding (`binding`)

Every content-area section in both schemas carries a `binding` object recording the candidate content binding for the design-time check. Shape:

```
{ consumer_id, sources, component, props: { <prop>: { "ref": "<source-id>" | "<source-id>#<heading-slug>" | "<source-id>#<heading-slug>@heading" | ["<source-id-or-slice>", ...] } | { "literal": <value> } | { "projection": "<name>" } }, shown: string[], settings?: string[] }
```

On website pages a fragment names a heading's slug (a unique H3 when sections share the source). A counter id printed in an `EVIDENCE` line, such as `#list-2`, is not a ref.

```json
"binding": {
  "consumer_id": "hero",
  "sources": ["hero"],
  "component": "comp-hero",
  "props": {
    "heading": { "ref": "hero" },
    "body": { "ref": "hero#pricing-note" },
    "variantLabel": { "literal": "Since 1998" }
  },
  "shown": ["heading", "body", "ctaText", "ctaHref"],
  "shared_with": ["service-intro"]
}
```

- `consumer_id`: the section's resolved consumer ID and data key — the `consumer` field when present (multi-source and props-only sections must declare it), else the bare source ID, the canonical dataset identity for `dataSource` sections.
- `sources`: the normalized ordered writer-source list; empty for props-only and canonical sections.
- `component`: the section's `component` ID.
- `props`: one key per real prop the component renders — never invent prop keys just to claim a source. Each bound prop maps to `{ "ref": "<source-id>" }`, `{ "ref": "<source-id>#<heading-slug>" }` — on website pages a fragment names a heading's slug (a unique H3 when sections share the source), and a counter id printed in an `EVIDENCE` line, such as `#list-2`, is not a ref — `{ "ref": "<source-id>#<heading-slug>@heading" }` for a heading bound beside its own steps or rows — the `@heading` ref resolves the heading text alone, never the nested steps or rows, `{ "ref": ["<source-id>", "<other-source>", ...] }` when one prop consumes several sources in array order, `{ "literal": <value> }` for an approved literal value, or `{ "projection": "<name>" }` binding the prop to a script-built collection from the stamped page plan. A literal is judged by its value's shape: paths, schemes, anchors and asset names are declared targets; every other string is a literal, never a link by prop name. One prop holds one source: a raw value carrying `projection` together with `ref` or `literal` is refused.
- `shown`: the prop names the approved design renders for this section.
- `outside`: optional object map `{ "<prop>": "<producer-name>" }` declaring a shown prop a step outside the writer file fills (an API projection, a commerce backend, a later integration). Every value is a non-blank producer name; a malformed map fails `binding-invalid`. A declared prop is exempt from `blank-shown`: an empty or missing value is legal because its producer delivers it later.
- `settings`: optional list of field paths in the vocabulary's own form (`linkTarget`, `items[].icon`) naming composed values that only set an icon, attribute, style, schema or behaviour. List a composed value there only when no visitor reads it, never a value a visitor reads. Each listed path must hold a value the composer wrote, as a binding literal or in `section.props`; a path bound by a ref or a projection, a path naming no composed value, or a `settings` value that is not a list of non-blank strings fails `binding-invalid`. Render coverage treats a leaf as structure only when both its path and its value match a listed setting and no earlier classification took it: a path the vocabulary classes as copy stays copy, and a link-pattern value stays a link.
- `shared_with`: the other consumer IDs sharing a writer source with this binding; emitted only when one source feeds more than one binding on the page, with each consumer's slice refs resolving to unique H3 headings.

**Required means shown:** a prop in `shown` is required on that page; the `shown` list is learned from the approved source (mockup for custom, approved component/design evidence for templates) before output.

**CTA rule:** a link CTA needs a bound label prop and a resolvable target prop; a form CTA needs a submit-label prop and an action. A literal href value on a form CTA is a fake href and fails as `unresolved-ref`.

**Fragment rule:** a `#frag` or `/route#frag` target resolves on the page's writer heading slugs and, on CUSTOM pages with a bound mockup, every `id` attribute in the approved mockup markup. On template compositions the finalize gates bind `_component-library.html` by flag and each member page's anchors additionally cover the inner `id`s of the components that member mounts: the component map's `mount: "layout"` components, each active section's `component`, and each active section's `content_atoms` under `condition: "always"`. A `when_present` atom, a conditionally absent section, and a component no member mounts approve nothing; the `comp-*` wrapper id itself is never an anchor.

**Services directory rule:** a local `services-grid` writer section binds `comp-section-services-directory` with shape `child-listing` — grouped copy binds `groups`, flat copy binds `items`.

**Action-function rule:** every action the approved design shows works wherever it sits: label and target kept as a pair, no blank or placeholder target, internal routes and fragments resolve, phone and email match the business source, forms follow the form-integration stages with unproven delivery recorded as unverified (never a provider call at finalize), and conditional actions checked where their condition applies. Position and presence follow the approved evidence. The composer never invents a closing CTA: a missing or conflicting action is reported in the section rationale, never filled in.

## Navigation Spec Schema (navigation-spec-v1)

Produced alongside composition files when `navigation.md` exists in the IA deliverable. Defines the IA-authoritative navigation hierarchy consumed by the dev skill.

```json
{
  "$schema": "navigation-spec-v1",
  "desktop": {
    "items": [
      { "label": "Home", "href": "/", "type": "link" },
      {
        "label": "Services", "href": "/services", "type": "dropdown",
        "groups": [
          {
            "header": "Residential",
            "headerClickable": false,
            "items": [
              { "label": "Plumbing", "href": "/plumbing" },
              { "label": "Electrical", "href": "/electrical" }
            ]
          }
        ]
      },
      {
        "label": "Solutions", "href": null, "type": "mega-menu",
        "categories": [
          {
            "label": "By Industry",
            "featured": true,
            "items": [
              { "label": "Healthcare", "href": "/solutions/healthcare" },
              { "label": "Retail", "href": "/solutions/retail" }
            ]
          }
        ]
      },
      { "label": "Get Started", "href": "/contact", "type": "cta" }
    ]
  },
  "mobile": {
    "items": "inherit"
  },
  "footer": {
    "columns": [
      {
        "heading": "Services",
        "links": [
          { "label": "Plumbing", "href": "/plumbing" },
          { "label": "Electrical", "href": "/electrical" },
          { "label": "Privacy Settings", "href": null, "action": "consent-open" }
        ]
      }
    ]
  }
}
```

### Desktop Item Types
- `link`: Simple top-level navigation link (`label`, `href`)
- `dropdown`: Expandable group with `groups[]`, each containing `header`, `headerClickable` (boolean), and `items[]`
- `mega-menu`: Multi-column dropdown with `categories[]`, each containing `label`, `featured` (boolean), and `items[]`
- `cta`: Call-to-action button (`label`, `href`)

### Validation Rules
- `link` and `cta` items must have non-empty `href` values
- `dropdown` and `mega-menu` parents MAY use `href: null` (or omit `href`) when non-clickable
- Every non-null `href` must resolve to a URL in the IA site tree
- Every non-null `href` must pass scheme safety checks: reject `javascript:`, `data:`, `vbscript:`, `file:`, protocol-relative `//`, and control characters
- Non-clickable headers (`headerClickable: false`) must NOT appear as standalone pages in the IA
- Every `type: "dropdown"` must have at least one group with at least one item
- Every `type: "mega-menu"` must have at least one category with at least one item
- Footer column `links[]` entries are a union: `{label, href: string}` (route link) or `{label, href: null, action}` with `action` from the closed list `["consent-open"]`; an entry carrying both a route `href` and an `action`, neither, or an unlisted `action` is refused
- `action` is refused on `desktop.items[]` entries and their nested group/category items
- `mobile.items` must be `"inherit"` or a separate items array

## Validation Rules

1. **Component existence:** Every `component` value must exist as a key in `_component-map.json`
2. **Variant validity:** `image` variant only allowed if the component has `imageVariant` in the map
3. **Order sequence:** `order` values must be sequential with no gaps
4. **Path safety:** All `media_path` values, including `images[].by_page` member `media_path` values, must pass safety checks (no `../`, no external URLs, no `data:`, no `javascript:`)
5. **Coverage:** Every CUSTOM page and every template type must have a composition file
6. **SECONDARY exclusion:** SECONDARY pages must NOT have composition files
7. **Navigation spec:** When `_navigation-spec.json` is produced, all non-null hrefs must resolve against the IA site tree and pass scheme safety checks
8. **Props structure:** When present, `props` must be a plain JSON object (not a string, array, or null)
9. **Images structure:** When present, `images` must be an array of objects each with `slot` (string) and `media_path` (string). On `template-composition-v1` sections an entry may instead carry `by_page`: an object mapping `pages[]` member unit IDs to `{ media_path, alt }`, both required per member; a scalar `media_path` on a `by_page` entry is an inert placeholder. No duplicate slots within a section.
10. **Images fallback:** When `images` is absent, the legacy `image` field is used. When both are present, `images` takes precedence.
11. **Atom structure:** When `content_atoms` is present, it must be an array of objects each with `role` (string), `atom` (valid `comp-*` ID from `_component-map.json`), and `condition` (`"always"` or `"when_present"`)
12. **Atom uniqueness:** Each `atom` value within a section's `content_atoms` should reference exactly one component ID (no concatenated strings)
13. **Content authority:** Every section declares exactly one of three exclusive branches. (a) Writer sources: `content_source` (`composition-v1`) or `content_mapping` (`template-composition-v1`) set to `"<id>"` (one writer section ID) or `["<id>", ...]` (an ordered, non-empty list of unique writer section IDs; list order is the render order). (b) Props-only: `content_source: "props"` or `content_mapping: "props"` — the literal `"props"` marks a section that renders its resolved `props` alone; `"props"` is a reserved token, never a writer section ID and never a list member. (c) Canonical: `dataSource`, never combined with `content_source`, `content_mapping`, or the `"props"` marker. `dataSource.kind` must be `"canonical"`, `dataSource.source` must be `"navigation-spec-v1"`, `dataSource.projection` must be a production projection registered in `.claude/docs/canonical-data-sources.md` (`county-grouped-cities`, `service-family-routes`, `location-family-routes`, `related-page-routes`), and `dataSource.variant` is optional with `"default"` as the absent-value identity — except for `related-page-routes`, which requires an explicit `--<page-route-slug>` variant. A `related-links` section gets `items` from the `related-page-routes` dataSource or from a writer section's `office-towns` prop projection, never from composition `props`. A writer section's `binding.props.<prop>` value may be `{ "projection": "<name>" }`, binding that prop to a script-built collection from the stamped page plan; the one registered prop projection is `office-towns` — the page's office's `geo_area` routes in plan order without the page's own town member, items `{ title, href }`. One prop holds one source: a raw value carrying `projection` together with `ref` or `literal` is refused.
14. **Section shape declaration:** Every content-rendering section must declare a role — including the member-item roles `testimonials`, `office-directory`, and `tv-appearances` on sections that render those collections. Atom mode declares roles on `content_atoms[].role`; legacy non-atom mode declares a top-level `shape: "<role>"` field.
15. **Section shape vocabulary:** Every declared role must resolve to an entry in `.claude/skills/_shared/schemas/section-shape-contract.ts`; unresolved or missing roles HALT as `SECTION_SHAPE_UNDECLARED`.
17. **Component shape membership:** Roles bind to their consuming component — `content_atoms[].role` checks that atom's `atom` component, never the section's wrapper `component`; a section without `content_atoms` binds its `shape` to `section.component`. The section pass runs first: for every bound pair whose component resolves to a `_component-map.json` entry, each declared role must appear in that entry's `consumes_shape`; an absent or empty `consumes_shape` on a bound entry HALTs `COMPONENT_SHAPE_UNDECLARED`, a missing role HALTs `COMPONENT_SHAPE_MISMATCH`. The map sweep runs second: every `_component-map.json` entry that `componentRequiresShape` in `.claude/skills/_shared/schemas/section-shape-contract.ts` rules shape-required must declare a non-empty `consumes_shape` — `COMPONENT_SHAPE_UNDECLARED` otherwise. A `component` with no map entry or an absent map defers to the bindings check.
18. **One geo surface:** Each page declares at most one geo surface — a section with declared role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}` or a `binding.props` value `{ "projection": "<name>" }` with `<name>` a geo prop projection (`office-towns`).
19. **Orphan written sections:** Every `<!-- section: id -->` marker in a written page file must be referenced by a composition section — a scalar `content_mapping`/`content_source` value or any entry in its ordered list (conditional sections count). A declared writer source with no matching marker is the reverse failure.
21. **Candidate binding:** Every content-area section carries a `binding` keyed by its consumer ID, and every `{ "ref": "<source-id>[#<heading-slug>[@heading]]" }` value (`@heading` binds the heading unit of the slice; on website pages a fragment names a heading's slug, a unique H3 when sections share the source, and a counter id printed in an `EVIDENCE` line, such as `#list-2`, is not a ref) — or every element of an ordered `"ref": [...]` list — in `binding.props` resolves to a source declared in `binding.sources`. A prop value may instead take the projection form `{ "projection": "<name>" }` beside `ref`/`literal` forms; a raw value carrying `projection` together with `ref` or `literal` is refused. `binding.settings`, when present, must be a list of non-blank field paths, and every listed path must name a composed value (a `binding.props` literal or a `section.props` value), never a ref- or projection-bound path; any other shape fails `binding-invalid`.
22. **Videos structure:** When present, `videos` must be an array of objects each with `slot` (string) and `use_id` (string). No duplicate slots within a section. `use_id` names a use declared in the project's `video-uses.json`/`video-map.json`; it is an identifier, not a path, so the Gate-3 path-safety scan does not apply to it. Video uses never appear in `images[]`.
