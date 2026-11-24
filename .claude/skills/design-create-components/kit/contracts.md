# Contract Definitions

Schemas and validation criteria for design-create-components handoff artifacts.

## Gap Analysis Table Schema

The gap analysis table (Phase 2 output) has the following columns:

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| `comp_id` | string | Yes | `comp-section-{root}`, `comp-block-{root}`, or `comp-{root}` identifier, kebab-case |
| `category` | enum | Yes | One of 10 taxonomy categories (see below) |
| `status` | enum | Yes | `matched`, `needs-adaptation`, `needs-creation` |
| `source` | enum | Yes | `variant` (extracted from chosen variant HTML), `content` (originated from content shape), or `ia` (required by IA navigation specification) |
| `imageEligible` | boolean | Yes | Whether this section can have a meaningful image variant |
| `pages` | string[] | Yes | Page types that use this component |
| `priority` | number | Yes | Build priority (1 = highest) |
| `notes` | string | No | Specific requirements or adaptation details |

### Image-Eligible Categories

Sections classified as `imageEligible: true`:
- `heroes-banners` -- hero images, CTA banners with background photos
- `cards` -- service cards, team cards with portraits
- `content-blocks` -- about sections, story sections with supporting photos
- `layout` -- split layouts with image + text

Sections classified as `imageEligible: false`:
- `atoms`, `navigation`, `form-elements`, `feedback`, `data-display`, `overlays`

For image-eligible sections, the component skill builds two versions: `comp-section-{root}` or `comp-{root}` (self-contained typography/pattern/color design) and `comp-section-{root}-image` or `comp-{root}-image` (photo-integral layout).

**Differentiation Contract:** Both variants must pass the Independence Test -- structurally different HTML with different grid/flex arrangement and different visual weight distribution. The base variant must look intentionally complete without imagery (no image-shaped wells). The image variant must have the photograph as structurally integral (removing it would break the layout). Same layout with image swapped for gradient = VIOLATION.

### Status Values

| Status | Meaning |
|--------|---------|
| `matched` | Existing component covers this section exactly |
| `needs-adaptation` | Existing component needs modification for this project |
| `needs-creation` | No existing component, must be built from scratch |

### Source Values

| Source | Meaning |
|--------|---------|
| `variant` | Component extracted from the chosen variant HTML -- the variant provides both structure and aesthetic |
| `content` | Component originated from content shape / IA specification with no variant equivalent -- the content shape provides structural intent, the variant provides aesthetic language |
| `ia` | Component required by IA navigation specification -- the IA specifies dropdown/mega-menu hierarchy that the variant's flat nav doesn't support; component needs adaptation or creation to handle the navigation depth |

### Content Shape Coverage Contract

The component library must cover every section specified across all pages in the IA. At skill completion:
- Every IA section has a corresponding `comp-*` class in the library
- All content-originated components have `source: content` in the gap table and component map
- Missing content coverage is a **HALT** condition -- the skill must not complete with gaps

Card navigation (one native link per destination, the stretched title link as the taught default) is a construction rule specified by `subroutines/build/component-construction.md` § Card Navigation Rule.

### Navigation Coverage Contract

When `_navigation-spec.json` (from `composition_maps_path`) or `ia_path/navigation.md` specifies navigation items with dropdown or mega-menu hierarchy, the component library must include standalone navigation components for each pattern:

| IA Annotation | Required Component Type | Example |
|---------------|------------------------|---------|
| `type: "dropdown"` | Standalone dropdown component | `comp-dropdown-services` |
| `type: "mega-menu"` | Standalone mega-menu component | `comp-mega-menu-shop` |
| Any dropdown/mega-menu exists | Mobile navigation with expandable sub-items | `comp-mobile-nav` |

**HALT condition:** `NAV_COVERAGE_FAILED: IA requires [type] but no component covers it` -- when the IA specifies dropdown/mega-menu navigation items but the component library has no standalone navigation component marked for adaptation or creation to support the required hierarchy depth.

**Mobile rule:** When desktop navigation includes ANY dropdown or mega-menu, a mobile navigation component with accordion/drawer sub-items is also required.

**Standalone principle:** Navigation dropdown/mega-menu components are shown as standalone `comp-*` entries, not embedded inside `comp-header`. This makes each independently referenceable by developer skills.

Render-time consumption of those standalone components is specified by `/.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`.

### E-commerce Coverage Contract

When the IA page metadata includes e-commerce `pageType` tokens, the component library must include every required component below even if the chosen variant is homepage-only or the variant lacks a visible shop section.

Classifier rules:

- Read only `handoff.inputs.pages[i].pageType`.
- Treat canonical IA tokens as uppercase: `PRODUCT`, `CATEGORY`, `COLLECTION`, and `FUNCTIONAL`.
- Normalize matched tokens to lowercase for downstream `ecommerce_page_types` records.
- Do not infer e-commerce coverage from URL slugs, page titles, or broader allowlists.
- Ignore entries without a canonical token.

<!-- verifier-contract: column-order Page-type Trigger | Required URL Pattern | Required Shape Type | Required Component ID | Taxonomy Category -->
| Page-type Trigger | Required URL Pattern | Required Shape Type | Required Component ID | Taxonomy Category |
| --- | --- | --- | --- | --- |
| PRODUCT | --- | pdp-layout | comp-section-pdp-layout | layout |
| PRODUCT | --- | product-specs | comp-section-product-specs | data-display |
| PRODUCT | --- | subscribe-save | comp-block-subscribe-save | content-blocks |
| PRODUCT | --- | cross-sell | comp-section-cross-sell | cards |
| CATEGORY | --- | category-grid | comp-section-category-grid | layout |
| CATEGORY | --- | category-sidebar | comp-block-category-sidebar | navigation |
| CATEGORY | --- | breadcrumb-trail | comp-block-breadcrumb-trail | navigation |
| COLLECTION | --- | category-grid | comp-section-category-grid | layout |
| COLLECTION | --- | breadcrumb-trail | comp-block-breadcrumb-trail | navigation |
| FUNCTIONAL | ^/cart/?$ | cart-summary | comp-section-cart-summary | data-display |
| FUNCTIONAL | ^/cart/?$ | cart-line-item | comp-block-cart-line-item | cards |
| FUNCTIONAL | ^/checkout(/\|$) | checkout-steps | comp-section-checkout-steps | layout |
| Any PRODUCT\|CATEGORY\|COLLECTION\|FUNCTIONAL | --- | trust-signal-bar | comp-block-trust-signal-bar | feedback |
| Any PRODUCT\|CATEGORY\|COLLECTION | --- | service-cross-link | comp-block-service-cross-link | navigation |

**HALT condition:** `HALT: ECOMMERCE_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]` -- when the IA page metadata requires e-commerce coverage but the gap table omits one or more required component IDs.

### Local-Business Coverage Contract

When `handoff.inputs.business_scope` is `PLB` or `SAB`, `handoff.inputs.industry` is one of the picker-supported local-business industries, and the IA page metadata includes at least one page with pageType `SERVICE`, the component library must include the canonical local-business sections below even if the chosen variant is homepage-only or lacks a visible gallery or service-area grid.

Classifier rules:

- Read only `handoff.inputs.business_scope`, `handoff.inputs.industry`, and `handoff.inputs.pages[i].pageType`.
- Treat `business_scope` matches as uppercase `PLB` or `SAB`.
- Treat industry matches as lowercase `plumbing`, `hvac`, `electrical`, or `roofing`.
- Normalize page type tokens to lowercase kebab case.
- Do not infer local-business coverage from URL slugs, page titles, or broader industry allowlists.

<!-- verifier-contract: column-order Business Scope Trigger | Industry Trigger | Page Type Trigger | Required Component ID | Taxonomy Category | consumes_shape | Reference Template -->
| Business Scope Trigger | Industry Trigger | Page Type Trigger | Required Component ID | Taxonomy Category | consumes_shape | Reference Template |
| --- | --- | --- | --- | --- | --- | --- |
| PLB\|SAB | plumbing\|hvac\|electrical\|roofing | SERVICE | comp-section-client-gallery | data-display | `["client-gallery"]` | libraries/canonical-sections/client-gallery.md |
| PLB\|SAB | plumbing\|hvac\|electrical\|roofing | SERVICE | comp-section-service-area-grid | data-display | `["service-area-grid"]` | libraries/canonical-sections/service-area-grid.md |

**HALT condition:** `HALT: LOCAL_BUSINESS_COVERAGE_FAILED: [comma-separated comp_ids missing from gap table]` -- when the local-business trigger preconditions are satisfied but the gap table omits one or more required component IDs.

When these rows are injected into `_component-map.json`, their `consumes_shape` values use public role tokens from `.claude/skills/_shared/schemas/section-shape-contract.ts`, not internal `shape_kind` values.

## Component Spec Format

Each component in `_component-library.html` must have:

```html
<!-- Section container example -->
<div id="comp-section-{root}" class="comp-wrapper">
  <div class="comp-label">[Component Name] -- [category]</div>
  <section data-section="{root}" class="...">
    <!-- Component content with block children -->
  </section>
</div>

<!-- Block example -->
<div id="comp-block-{root}" class="comp-wrapper">
  <div class="comp-label">[Block Name] -- [category]</div>
  <div data-section="{root}" class="...">
    <!-- Block content -->
  </div>
</div>
```

### Wrapper Rules

- `id` must use the three-prefix convention: `comp-section-{root}`, `comp-block-{root}`, or `comp-{root}` (standalone)
- `id` must be unique across the entire library
- The inner element's `data-section` value equals the root name (strip `comp-section-`, `comp-block-`, or `comp-` prefix in that specificity order)
- Inside a `comp-section-*` `comp-wrapper`, the `data-section` root is the first element child: no element (band, wrap or container div) sits between the wrapper and the root. A `comp-label` sibling is allowed. A band belongs on or inside the `data-section` root itself; two sections that share one band become one section with two blocks. Block and standalone wrappers are not checked.
- Category label is informational (not parsed by automation)

### Section Padding Rule

The `<section>` element inside each `comp-wrapper` must carry the section's own edge padding via `py-*`/`px-*` Tailwind utilities. This makes section padding part of the canonical component definition -- downstream agents (dev-build-astro) see exactly what section padding the design intended. Child elements inside the `<section>` carry only internal spacing (gaps between siblings, content width constraints), never section-level vertical or horizontal padding.

## _component-map.json Schema

```json
{
  "$schema": "component-map-v1",
  "components": {
    "comp-section-{root}": {
      "astroComponent": "Section{PascalRoot}.astro",
      "status": "matched | inline | needs-creation",
      "source": "variant | content | ia",
      "category": "<taxonomy-category>",
      "notes": "Optional notes"
    }
  },
  "pageComposition": {
    "[template-type]": {
      "bodyBackground": "base",
      "svgSymbols": ["leaf-1", "petal-cluster"],
      "globalDecorations": ["linen-texture-overlay"],
      "pages": ["homepage"],
      "sections": [
        { "component": "comp-hero-home-image", "background": "", "decorations": ["bg-blob-1"], "wrapper": null }
      ]
    }
  }
}
```

### Field Definitions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `$schema` | string | Yes | Must be `"component-map-v1"` |
| `components` | object | Yes | Map of `comp-*` IDs to component metadata |
| `pageComposition` | object | No | Per-template-type page composition specs (see Page Composition Schema below). **Legacy** -- for website blueprint flows, the authoritative source is `composition_maps_path` from `design-create-compositions`. |
| `astroComponent` | string | Conditional | Astro filename -- required when `status: "matched"` |
| `status` | enum | Yes | `matched`, `inline`, or `needs-creation` |
| `source` | enum | Yes | `variant`, `content`, or `ia` -- tracks component origin through pipeline |
| `category` | enum | Yes | One of 10 allowed taxonomy values |
| `notes` | string | No | Freeform notes |
| `imageVariant` | string | No | For base components: ID of the image variant (e.g., `"comp-hero-home-image"`) |
| `imageVariantOf` | string | No | For image components: ID of the base variant (e.g., `"comp-hero-home"`) |
| `requiresImage` | boolean | No | `true` for image variant components that need a photo to render correctly |
| `imageTreatment` | object | No | Photo treatment metadata: `{ objectFit, overlay, filter, aspectRatio, cropGravity }` |
| `contentArea` | object | No | Content rendering specs for section-level components that render writer markdown (see below) |
| `consumes_shape` | string[] | Conditional | Public section roles consumed by this component. Required for content-rendering `comp-section-*` and `comp-block-*` entries; optional for layout, atom, and navigation entries. Array-always: single shape uses `["body-prose"]`; multiple accepted roles use `["body-prose", "list-items"]`. |
| `markdownFields` | string[] | No | Props on this component interface that contain writer-authored markdown and must render through `md()` or `mdInline()`. Independent from `contentArea`: `markdownFields` declares markdown-typed props; `contentArea` declares long-form prose container styling and overflow behavior. |

### Image Prop Contract

Components that declare a singular `image: { src, alt }` prop receive `entry.image`, derived by `dev-build-astro` from `entry.images[0]` only when exactly one image exists. Components that declare `images: SectionImage[]` receive the canonical `entry.images` array.

`requiresImage: true` on an image variant is the downstream HALT predicate consumed by `phases/image-prop-wiring`. When that flag is true and no source resolves for the required slot, the build halts before page assembly instead of rendering an image-shaped fallback.

### Allowed Category Values

```
atoms, content-blocks, form-elements, cards, heroes-banners,
navigation, feedback, data-display, layout, overlays
```

Any value not in this list is rejected by `verify-mockup-fidelity.js`.

### Status Enforcement

In strict mode (`--strict` flag on verification scripts):
- `needs-creation` -> **FAIL** (all components must be built before proceeding)
- `matched` with empty `astroComponent` -> **FAIL** (must reference the built component)
- `inline` -> OK (embedded in parent, no separate file needed)

## _variant-code/manifest.json Schema

Written beside `_component-map.json` by component-construction. Records the variant's carried code: styles, scripts, external dependencies, and every rebased relative URL.

```json
{
  "schema": "variant-code-v1",
  "variant": "<chosen variant file>",
  "styles": [
    { "file": "styles/base.css", "order": 1, "selectors": [".hero", ".card"] }
  ],
  "scripts": [
    { "file": "scripts/nav.js", "kind": "classic", "order": 1, "init": "initNav", "cleanup": "destroyNav", "selectors": ["#nav", ".nav-toggle"] }
  ],
  "dependencies": [
    { "url": "https://cdn.example.com/lib.js", "kind": "script", "before": ["scripts/nav.js"] }
  ],
  "rebased_urls": [
    { "from": "assets/base.css", "to": "_variant-code/styles/base.css" }
  ]
}
```

### Field Definitions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `schema` | string | Yes | Must be `"variant-code-v1"` |
| `variant` | string | Yes | The chosen variant HTML file |
| `styles` | array | Yes | Carried stylesheets: `{file, order, selectors}` -- `file` is the path under `_variant-code/`, `order` is document order, `selectors` are the selectors it defines that sections depend on |
| `scripts` | array | Yes | Carried scripts: `{file, kind, order, init, cleanup, selectors}` -- `kind` is `classic` or `module`, `init` runs on page load and `pageshow` restore, `cleanup` runs on `pagehide` |
| `dependencies` | array | Yes | External dependencies: `{url, kind, before: [file]}` -- `before` lists the carried files that must load after this dependency |
| `rebased_urls` | array | Yes | Every relative URL rewritten to its carried location: `{from, to}` |

## _motion-record.json Schema

Written beside `_component-map.json` by component-construction. Per-section record of what moves and the scenarios that verify it. A section with no motion has no entry. The parity checker replays a scenario's actions and wait durations exactly as written, reading each observed `start` after load and each `end` after the actions, as the value the target reaches within the checker's deadline.

```json
{
  "schema": "motion-record-v1",
  "variant": "<chosen variant file>",
  "sections": {
    "<section_id>": {
      "description": "What moves, trigger, start and end states, dependencies, reduced-motion and touch behaviour",
      "scenarios": [
        {
          "id": "hero-reveal",
          "target": ".hero-title",
          "actions": [{ "type": "scroll", "args": {} }],
          "observe": [{ "property": "opacity", "start": "0", "end": "1" }],
          "tolerance": "0.05",
          "status": "automated"
        }
      ]
    }
  }
}
```

### Field Definitions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `schema` | string | Yes | Must be `"motion-record-v1"` |
| `variant` | string | Yes | The chosen variant HTML file |
| `sections` | object | Yes | Map of `section_id` to motion entries; a section with no motion has no entry |
| `sections.<id>.description` | string | Yes | What moves, trigger, start and end states, dependencies, reduced-motion and touch behaviour |
| `sections.<id>.scenarios` | array | Yes | Verification scenarios for this section's motion |
| `scenarios[].id` | string | Yes | Scenario identifier |
| `scenarios[].target` | string | Yes | CSS selector of the element under test |
| `scenarios[].actions` | array | Yes | Ordered actions: `{type, args}` where `type` is one of `scroll`, `hover`, `click`, `focus`, `touch`, `wait` |
| `scenarios[].observe` | array | Yes | Observed properties: `{property, start, end}` |
| `scenarios[].tolerance` | string | Yes | Allowed deviation between expected and observed end state |
| `scenarios[].status` | enum | Yes | `automated`, `reviewer-approved`, or `untested` |

## Validation Criteria

### What Passes

- All `comp-*` IDs in library HTML have entries in `_component-map.json`
- All `category` values are from the allowed list
- No `status: "needs-creation"` remaining (strict mode)
- All `status: "matched"` entries have non-empty `astroComponent`
- `$schema` is `"component-map-v1"`

### What Fails

- Missing `_component-map.json` when `_component-library.html` exists
- Unknown category value in any entry
- `status: "needs-creation"` in strict mode
- `status: "matched"` with missing `astroComponent`
- `comp-*` ID in library HTML with no map entry
- `$schema` mismatch or missing

### Paragraph Census

When building components from source content, the rendered HTML must contain every paragraph from the source. For each section-level component:
- Count paragraphs in the source content section (text blocks separated by blank lines)
- Count `<p>` elements in the rendered component HTML
- When content density splitting distributes a section across multiple sub-components, aggregate paragraph counts across all sub-components sharing the parent topic. **Split-grouping rule:** sections share a parent topic when their `data-section` names start with the original source section name followed by a hyphen (e.g., source section `services` -> splits `services-overview`, `services-detail`, `services-pricing` all belong to the `services` group)
- Rendered count must equal or exceed source count (no drops -- splits may legitimately restructure content into more `<p>` elements)
- HALT condition: any section with fewer rendered paragraphs than source paragraphs -- `CONTENT_CENSUS_FAILED: [section-name] has [N] source paragraphs but only [M] rendered`

**Note:** Optional fields (`imageVariant`, `imageVariantOf`, `requiresImage`, `imageTreatment`, `contentArea`, `pageComposition`) are accepted when present or absent. `consumes_shape` is schema-optional but verifier-required for content-rendering `comp-section-*` and `comp-block-*` entries. Missing, non-array, empty, `unknown`, or unregistered values halt with `COMPONENT_SHAPE_UNDECLARED`.

### Container + Block Component Pattern

Section-level components are **layout containers** that render inner **block components** as children. Each content unit from the writer's output becomes a block component instance within the section container.

- **Container components** (`comp-section-*`) -- define section layout, background, padding, and how child blocks are arranged (grid, stack, alternating, etc.)
- **Block components** (`comp-block-*`) -- render individual content units (feature item, FAQ entry, testimonial, stat callout, etc.)

The `contentArea` spec below applies only to **intentional prose sections** (e.g., long-form article bodies, legal pages) where content should flow as styled markdown rather than structured subcomponents. Most sections use the container+block pattern instead.

### Block-First Rule for Custom Pages

On custom-designed pages (any non-template page), blocks are the **STRONG DEFAULT**. Prose (`contentArea`) is only appropriate when ALL of the following are true:
1. The content has NO repeating structural units
2. The content is genuinely flowing narrative
3. The section would look worse as cards/blocks than as typeset prose

Template pages (blog posts, legal pages, articles) may use prose freely.

| Content Signal | Treatment |
|---|---|
| 2+ similar items (services, features, stats, team) | must be blocks |
| Q&A pairs | must be blocks |
| Numbered steps or process | must be blocks |
| Single narrative with no repetition | May be prose |
| Mixed | Blocks for repeated items, prose for narrative portion |

### Content Area Schema (`contentArea`) -- Intentional Prose Only

Section-level components that render writer markdown as **intentional long-form prose** (not structured blocks) include a `contentArea` object specifying how the dev skill should render content. This is the exception path -- most content enters as structured block components.

```json
{
  "contentArea": {
    "proseClasses": "prose prose-lg max-w-3xl text-role-body prose-headings:text-role-heading prose-a:text-role-link",
    "maxParagraphs": 4,
    "overflow": {
      "wrapperClasses": "bg-surface-linen text-role-body py-16",
      "containerClasses": "max-w-6xl mx-auto px-6",
      "contentClasses": "prose prose-lg max-w-3xl text-role-body prose-headings:text-role-heading prose-a:text-role-link"
    },
    "overflowStrategies": ["accordion", "readmore"]
  }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `proseClasses` | string | Yes (when `contentArea` present) | Tailwind classes for the `<div set:html={md(...)}>` container -- typography, width, and only the paired semantic roles allowed by its wrapper surface (`text-role-body`, `prose-headings:text-role-heading`, `prose-a:text-role-link`, with `text-role-muted` or `text-role-inverse` only when the surface map permits them). Requires `@tailwindcss/typography` plugin (loaded via the pinned preview CDN `https://cdn.tailwindcss.com/3.4.17?plugins=typography`) |
| `maxParagraphs` | number | No | Maximum paragraph count before overflow treatment activates. When content exceeds this threshold, the dev skill must apply overflow strategy. Default: no limit (render all content inline) |
| `overflow` | object | No | Overflow subsection treatment. When present, the dev skill uses these exact classes instead of inventing its own |
| `overflow.wrapperClasses` | string | Yes (when `overflow` present) | Outer wrapper classes -- exactly one declared `bg-surface-<name>` class, its paired body role, and layout utilities. The surface must differ from the parent section surface |
| `overflow.containerClasses` | string | Yes (when `overflow` present) | Container classes -- max-width, horizontal centering, horizontal padding |
| `overflow.contentClasses` | string | Yes (when `overflow` present) | Content area classes within the overflow subsection -- prose typography plus only foreground roles permitted by `overflow.wrapperClasses`' semantic surface |
| `overflowStrategies` | string[] | No | Ordered list of overflow handling strategies. First strategy is default. Values: `"subsection"` (new visual block with `overflow` classes), `"accordion"` (collapsible `<details>` regions), `"readmore"` (truncate with "Read more" toggle). When absent, defaults to `["subsection"]` |

**Eligibility heuristic:** Components whose canonical HTML contains a prose content region -- body paragraphs, long-form descriptions, or any area where the dev skill will render writer-provided markdown -- get `contentArea`. This follows the same judgment pattern as `imageEligible`. Atoms, navigation, form-elements, and purely structural components do not need it.

### Markdown Field Declaration

Components that render writer-authored prose declare those props in `markdownFields`. The declaration is top-level on the component-map entry, sibling to `contentArea`, because it types the component interface rather than the prose container. Populate it for every prop the generated Astro component renders through `md()` or `mdInline()`. Omit it entirely when the component renders no markdown-bearing props of its own; do not write `markdownFields: []` for structural containers.

```json
{
  "components": {
    "comp-block-sla-list": {
      "astroComponent": "blocks/BlockSlaList.astro",
      "status": "matched",
      "source": "content",
      "category": "content-blocks",
      "markdownFields": ["statement"]
    },
    "comp-section-service-grid": {
      "astroComponent": "sections/SectionServiceGrid.astro",
      "status": "matched",
      "source": "content",
      "category": "layout"
    }
  }
}
```

`comp-section-service-grid` omits `markdownFields` because it only arranges block children. The child block declares its own markdown props.

### Page Composition Schema (`pageComposition`) -- Legacy

> **Note:** For website blueprint flows, the authoritative source for page composition is the separate composition map JSON files produced by `design-create-compositions` (referenced via `composition_maps_path`). The `pageComposition` key is retained for backward compatibility and standalone/direct-mode workflows.

Structured page-assembly specs that tell the dev skill how to compose components into complete pages. One entry per IA template type. This is a top-level key in `_component-map.json`, sibling to `components`.

```json
{
  "pageComposition": {
    "homepage": {
      "bodyBackground": "base",
      "svgSymbols": ["leaf-1", "petal-cluster"],
      "globalDecorations": ["linen-texture-overlay"],
      "pages": ["homepage"],
      "sections": [
        { "component": "comp-hero-home-image", "background": "", "decorations": ["bg-blob-1"], "wrapper": null },
        { "component": "comp-section-services", "background": "linen", "decorations": [], "wrapper": null },
        { "component": "comp-section-about-preview", "background": { "component_owned": { "component": "comp-section-about-preview", "variant": "banded" } }, "decorations": ["leaf-accent-right"], "wrapper": null },
        { "component": "comp-cta-banner", "background": "forest", "decorations": [], "wrapper": null }
      ]
    }
  }
}
```

#### Template-Type Entry Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `bodyBackground` | string | Yes | A background name the design system declares (emitted as `bg-surface-<name>`) for the page `<body>` or outermost wrapper |
| `svgSymbols` | string[] | No | SVG symbol IDs that must be included in the page's `<svg>` sprite block |
| `globalDecorations` | string[] | No | Page-level decorative elements applied outside any section (texture overlays, grain filters) |
| `pages` | string[] | Yes | Page slugs that use this template composition (e.g., `["homepage"]`, `["about", "team"]`) |
| `sections` | array | Yes | Ordered array of section entries -- defines section render order for this template |

#### Section Entry Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `component` | string | Yes | `comp-*` ID referencing a component in the `components` map |
| `background` | string \| object | No | Three states: omitted or `""` inherits the body surface; `"<name>"` applies the `bg-surface-<name>` class of a background the design system declares; `{"component_owned": {"component": "<comp-*>", "variant": "<variant>"}}` records the component and variant that paint the section's surface -- the build adds nothing |
| `decorations` | string[] | No | Decoration identifiers adjacent to or overlaying this section |
| `wrapper` | string | No | Wrapper pattern if section uses one (e.g., `"grid-3col"`, `"carousel"`, `null` for none) |

**Eligibility:** Every IA template type should have one `pageComposition` entry. Homepage composition is extracted from the variant HTML section order. Non-homepage compositions are derived from content shape / IA section contracts combined with the variant's aesthetic rhythm (the background rhythm chosen by the design, decoration density). In website blueprint flows, `design-create-compositions` produces expanded composition maps that supersede these entries.

## Naming Convention

Components use a three-prefix convention. The root name is the shape type from content-shape-extraction:

| Type | Design ID | Astro File | data-section |
|---|---|---|---|
| Standalone | `comp-{root}` | `{PascalRoot}.astro` | `{root}` |
| Section container | `comp-section-{root}` | `Section{PascalRoot}.astro` | `{root}` |
| Block | `comp-block-{root}` | `Block{PascalRoot}.astro` | `{root}` |

The `comp-section-`, `comp-block-`, or `comp-` prefix is stripped (in that specificity order) to derive `data-section`. This convention is enforced by `verify-mockup-fidelity.js`.

## _font-delivery.json

`_font-delivery.json` sits beside `_component-map.json` and carries the font note copied from the chosen variant's `<script type="application/json" id="font-delivery">` element. Its `assets_root` is `"_font-assets"`, a directory beside the note holding the copied local font files. `files[].path` values stay unchanged from the variant note and resolve relative to `assets_root`. The component library and every downstream consumer load fonts from this note, never from a `tokens.yaml` font URL.
