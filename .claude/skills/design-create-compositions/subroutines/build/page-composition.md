---
name: page-composition
parent_skill: design-create-compositions
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write composition deliverables
  - key: component_library_path
    type: path
    description: Path to component library directory (_component-library.html + _component-map.json)
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: ia_path
    type: path
    description: Path to IA deliverable (page list, pageType classifications)
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  optional:
  - key: media_path
    type: path
    description: Path to user-provided photos directory
  - key: mockup_path
    type: path
    description: Path to approved HTML mockup for extracting visual prop decisions (CUSTOM pages only)
  - key: unit_specs_path
    type: path
    description: Path to writer-copy unit specs consumed by the finalize validator to resolve propsSource bindings against canonical_section_props.
  - key: wireframes_path
    type: path
    description: Path to wireframe deliverables directory.
---

# Subroutine: build/page-composition

## Purpose

Build a bespoke composition JSON for a CUSTOM page by reading its written content and mapping content sections to design components from the component library.

## When to Use

Invoke during Step 4 of design-create-compositions (Round 2, parallel). One agent processes a batch of CUSTOM pages.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pages` | array | Yes | Batch of CUSTOM pages to compose (slug, url, content_file) (direct; batch uses `work.items`) |
| `content_path` | string | Yes | Root content deliverable directory (direct; batch reads the page's `work.items[].content_files` entry instead) |
| `component_map` | object | Yes | Parsed `_component-map.json` (direct; batch reads `work.items[].component_map_path` file instead) |
| `design_tokens` | object | Yes | Design system tokens for background/color decisions (direct; batch reads `work.items[].tokens_path` file instead) |
| `media_path` | string | No | Path to user photos directory (direct; batch reads the pool at `work.items[].photo_map_path`) |
| `mockup_path` | string | No | Path to approved HTML mockup for visual prop extraction (direct) or `work.items[].mockup_path` (batch, nullable) |
| `output_path` | string | Yes | Where to write composition JSON files |
| `content_files` | list | Yes (batch) | `work.items[].content_files` list; the page's content file entries |
| `component_map_path` | string | Yes (batch) | `work.items[].component_map_path` file (`_component-map.json`) |
| `tokens_path` | string | Yes (batch) | `work.items[].tokens_path` file (`tokens.yaml`) |
| `wireframe_path` | string | No (batch, nullable) | `work.items[].wireframe_path` file; canonical section order when non-null |
| `photo_map_path` | string | Yes (batch, nullable) | `work.items[].photo_map_path` — pool map JSON the composer picks from |
| `photo_notes_path` | string | No (batch, nullable) | `work.items[].photo_notes_path` — `media/photos/README.md` for alt text |

## Process

### For Each CUSTOM Page:

#### Step 1: Read Written Content

1. Read the page's `work.items[].content_files` entry (batch) or the page markdown file from `content_path` (direct)
2. Parse sections (### headings and their content)
3. Identify content shapes per section (prose, FAQ, stats, cards, etc.)

#### Step 2: Match Content to Components

For each content section:
1. Identify the content shape (heading-plus-prose, faq, stat-callouts, etc.)
2. Find the best matching component from the `work.items[].component_map_path` file (batch) or `component_map` object (direct):
   - FAQ content → `comp-section-faq` container + `comp-block-faq-item` blocks
   - Stats/numbers → `comp-section-stats` or `comp-section-metrics`
   - Feature lists → `comp-section-features` + `comp-block-feature-item`
   - Prose blocks → `comp-section-content`
   - Hero content → `comp-hero-*` (standalone)
   - Child-page listings -> card component matching the child template type (for example service listings -> `comp-block-service-card`, blog listings -> `comp-block-blog-card`). When the component map has a matching card component, prefer it over generic `comp-section-content` for listing sections.
3. Determine variant (base vs image) based on:
   - Whether the section references images or photos
   - Whether the pool map has a fitting photo (batch) / `media_path` has relevant photos (direct)
   - Whether the component has an image variant

When `work.items[].design_evidence_path` is non-null (batch), read the approved component structure from that file as well; shown props and visual literals follow the approved evidence, never inference.

#### Step 3: Determine Section Order

**Wireframe order is authoritative.** When `work.items[].wireframe_path` is non-null (batch) or `wireframes_path` is available (direct), use the wireframe's section list order for this page type. The wireframe defines the canonical section sequence. Composition heuristics may annotate rationale but must not reorder sections.

When wireframes are not available (direct) or `wireframe_path` is null (batch), fall back to buyer journey principles:
1. Hero/introduction (awareness)
2. Problem/solution content (consideration)
3. Features/benefits (consideration)
4. Social proof/testimonials (decision)
5. FAQ (decision support)
6. CTA (action)

#### Step 4: Assign Backgrounds

Read the backgrounds the design system declares (batch: `work.items[].tokens_path`; direct: `design_tokens` object) and assign each section one of the three background states:

- Omitted or empty `""`: the section inherits the page surface
- `"<declared-name>"`: a background the design system declares (emitted as `bg-surface-<name>`); legacy `bg-surface-<name>` values resolve by name match, and an unmatched name is a validation error
- `{ "component_owned": { "component": "<comp-*>", "variant": "<variant>" } }`: the component paints its own surface and the build adds no background

Judge the section rhythm per the approved design; there is no alternation mandate.

#### Step 5: Assign Images

For image-variant sections:
1. In batch, use the pool entry's `width` and `height` to judge fit and `photo_notes_path`, when present, to judge what the photo shows. In direct mode, look for relevant photos in `media_path`.
2. In batch, prefix the selected pool entry's `output_path` with `/` and write it as `media_path`. In direct mode, write the selected photo's repo-relative path. Record why the photo fits in the section's `rationale`. When a mockup is provided, fill the image slots identified in Step 6b.
3. When no photo fits, leave the slot unfilled with a `suggestion` describing the intended image. Use the base variant where the approved design allows it.

For `comp-section-client-gallery`, use the same photo inputs and path rules to put available client photos in `images[]` as `{ slot, media_path }` entries. This applies when the gallery uses `variant: base` as well.

#### Step 6b: Mockup Enrichment (when `mockup_path` is provided)

Enrich each section payload with visual prop decisions from the approved mockup before the final JSON write. Skip the mockup read when `mockup_path` is absent (direct) or `work.items[].mockup_path` is null (batch); `binding` emission below still applies.

1. Read the approved mockup HTML file from `work.items[].mockup_path` (batch, when non-null) or `mockup_path` input (direct)
2. For each section being composed:
   - Locate the corresponding mockup section by matching the `component` ID against the mockup's section structure (component names, CSS class patterns, or data attributes)
   - Extract only visual decisions that are explicitly visible in the mockup:
     - Heading text splits
       Example: `<h1>Aesthetic<br><em>Medicine</em></h1>` -> `props.headingLine1 = "Aesthetic"`, `props.headingLine2 = "Medicine"`
     - Per-card or per-slot image assignments
       Example: a four-card grid with four visible images -> one `images[]` entry per card slot
     - Section or category labels
       Example: visible label text such as `"Non-Surgical Lifting"` -> `props.categoryLabel = "Non-Surgical Lifting"`
     - Eyebrow labels
       Example: a small label above the hero heading -> the component's real label prop (`props.eyebrow = "..."` when the component declares `eyebrow`, otherwise the component's real label prop name, never an invented key)
     - CTA literals
       Example: a visible button label plus its target -> the component's real CTA props (`props.ctaText`, `props.ctaHref` or the component's actual names). When the mockup shows a CTA the component cannot carry, or the mockup and writer CTA disagree, report it in the section rationale as missing-or-conflicting and leave the props unfilled; never invent a label or target
     - Item display order when it differs from content-source order
       Example: Ultherapy -> Liquid Lift -> Sculptherapy -> `props.itemOrder = ["ultherapy", "liquid-lift", "sculptherapy"]`
     - Layout direction or alternation
       Example: even items rendered with reversed layout -> `props.layout = "zigzag"`
     - Quote or attribution selection
       Example: a specific quote and attribution shown in the mockup -> `props.quoteText`, `props.quoteAttribution`
     - Stat value overrides
       Example: `MD / Physician-Performed` -> `props.stats = [{ "value": "MD", "label": "Physician-Performed" }]`
     - Rendered prop surface
       Example: mockup hero renders heading, body, and a CTA button -> `binding.shown = ["heading", "body", "ctaText", "ctaHref"]`. A prop the mockup renders becomes `binding.shown` on that page; a legal prop the mockup does not render stays out of `shown`.
   - Attach extracted values as `props` and `images` on the section object. Keep the client-gallery photo assignments from Step 5.
3. If a section cannot be matched to a mockup section, leave it unenriched. Downstream content extraction falls back to content-derived values.

**Extraction rule:** Only extract decisions that are concretely visible in the mockup HTML. Do not infer values that are not explicitly present. Each extracted prop must map to a known component prop name or image slot. A literal the mockup shows but no real prop can carry is reported as missing-or-conflicting in the section rationale, never invented or dropped silently.

**Binding emission:** Every section emits a `binding` object (`consumer_id`, `sources`, `component`, `props` refs and literals, `shown`) even when `mockup_path` is absent — the `sources`/`props` mapping is still required and `shown` may be minimal then. Every `binding.shown` prop resolves through the binding: bound in `binding.props` as a literal or a `ref` against declared `sources`, resolving non-blank (block-carried values count). A shown prop missing from `binding.props`, or resolving blank, fails `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>` — unless the prop is declared outside-fed: when a step outside the writer file fills the prop (an API projection, a commerce backend, a later integration), write `binding.outside = { "<prop>": "<producer-name>" }` naming its producer; a declared prop may stay empty and is checked only to exist. `binding.props` carries exactly one key per real prop the component renders — never invent prop keys just to claim a source. When one prop consumes several sources, express it as an ordered ref list: `{ "ref": ["intro", "detail"] }`. When a heading prop binds beside a steps or rows prop from the same section, ref the heading alone as `"<source-id>#<slug>@heading"` so its value carries the heading text, not the nested steps or rows. Literal values are judged by shape: write a path, scheme, anchor or asset name only for a real target — a component hook literal such as `shopify-cart-add` is a literal, not a link.

#### Step 6c: Canonical Section Framing Binding

For each section using `component: "comp-section-service-area-grid"`, emit a `propsSource` binding instead of copying framing values into `props`:

```json
"propsSource": {
  "kind": "canonical",
  "source": "unit-spec-v1",
  "projection": "service-area-framing",
  "variant": "<page's unit-spec page-type key>"
}
```

`variant` is the page's own unit-spec page-type key (`homepage`, `service-detail`, `industry-detail`, `geo-page`). Never write literal `eyebrow`, `headline`, `subhead`, or `cta` keys into the section's `props` — there is no literal escape. The finalize validator resolves the binding against `unit_spec.canonical_section_props.service-area-grid.<variant>.props` and halts with `CANONICAL_FRAMING_MISSING` when the block is absent or when `headline` or `subhead` is missing or empty; `eyebrow` is optional.

The same Composition Structure rules that govern template compositions apply here: shown actions follow the action-function rule (kit/contracts.md Candidate Binding) wherever the approved design puts them — never invent a closing CTA — and each page declares at most one geo surface (role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}`).

#### Step 6: Write Composition JSON

Write to `output_path/custom/[slug].json`:

```json
{
  "$schema": "composition-v1",
  "page": "/about",
  "pageType": "CUSTOM",
  "title": "About Us",
  "sections": [
    {
      "order": 1,
      "component": "comp-hero-about",
      "variant": "image",
      "rationale": "About page hero with team photo creates immediate personal connection",
      "content_source": "hero",
      "image": {
        "slot": "hero",
        "suggestion": "team group photo",
        "media_path": "/.spec/shared/business/media/photos/team/group.jpg"
      },
      "props": {
        "headingLine1": "About",
        "headingLine2": "Us"
      },
      "binding": {
        "consumer_id": "hero",
        "sources": ["hero"],
        "component": "comp-hero-about",
        "props": {
          "headingLine1": { "ref": "hero" },
          "headingLine2": { "ref": "hero" },
          "body": { "ref": "hero" }
        },
        "shown": ["headingLine1", "headingLine2", "body"]
      },
      "background": "base",
      "decorations": []
    }
  ]
}
```

Every `cta`-role section (a `shape: "cta"` section or one whose `content_atoms` carry `role: 'cta'`) binds an action prop: `ctaHref`/`href`/`link` for a link CTA (a real route or a real same-page fragment such as `#form-cta`), `action`/`submit*` for a form component — Gate 13's `action-missing` rule fails a cta-role section whose `shown` lists none. A needs-creation map entry's declared fields are its starting contract, not its ceiling: the composition defines the action prop the component build implements. A prop listed in `shown` always carries a value in `props` (`blank-shown` fails otherwise); when the copy gives no form delivery endpoint, the form `action` binds a literal self-post (`/<offer_slug>` or `/<offer_slug>#<form anchor>`) and delivery stays `UNVERIFIED`, never an unbound shown prop.

`content_source` accepts three forms: a single writer section ID, an ordered non-empty list of writer section IDs rendered in list order, or the literal `"props"` for a props-only section fed by its resolved `props`. Multi-source and props-only sections declare a `consumer` field for their consumer ID; a single-source section defaults to its bare source ID.

**Landing blueprint (`advertising-landing-page`):** the source ids are the census-kebab section ids. The unit's `content_sources` list (written by the planner from `prep/section-sequence.md`) is the exact list — bind those ids verbatim, never derive ids from the `##` headings inside `landing-page.md` (a heading like `## Hero Section` or `## Social Proof Section` is a label, not a source id). The unit's `route` is the composition's `page`. When `content_sources` is absent on a landing unit, kebab-case `prep/section-sequence.md` names in that file's order — the rule is `check-candidate-bindings.js`'s `kebabId`: strip parentheticals, lowercase, run every non-`[a-z0-9]` character to a single `-`, trim leading and trailing `-`. So `Form (CTA)` → `form`, `Hero` → `hero`, `Proof` → `proof`. `binding.sources` and `content_source` use those ids in sequence order; a section that consumes the whole page uses the unit's own stem (`landing-page`) as its single source. When several props consume one census source that carries ordered steps or H3 slices (the form section's field steps, the proof section's paragraphs), bind each prop to its own `source#<h3-slice>` ref so the claim is explicit — an ordered-step prop's claimed steps must still arrive in document order or `broken-relation` fails. `content_files` list the deliverable files the unit covers — `landing-page.md` for the base unit, `disclaimer.md` and `privacy-policy.md` for the SECONDARY units.

## Output

One composition JSON file per CUSTOM page at `output_path/custom/[slug].json`.

## Validation

- [ ] Every CUSTOM page in the batch has a composition JSON written
- [ ] Every section has a valid `component` reference from `_component-map.json`
- [ ] Section `order` values are sequential (1, 2, 3, ...)
- [ ] Every section has a `rationale` explaining the component choice
- [ ] Every section declares exactly one content authority (`content_source` ID or ordered ID list, `content_source: "props"`, or `dataSource`); multi-source and props-only sections carry a `consumer` ID
- [ ] Image variants used only for image-eligible components with available photos
- [ ] All `media_path` values are safe (no `../`, no external URLs)
- [ ] When `mockup_path` is provided: enriched sections use `props` only for component-facing visual decisions
- [ ] When `mockup_path` is provided: multi-image sections use `images` with one entry per distinct slot
- [ ] When `mockup_path` is absent: enrichment is skipped cleanly and no `props` or `images` fields are added
- [ ] Every section carries a `binding` object keyed by its consumer ID, with every `props` ref (or ref-list element) resolving to a source declared in `binding.sources`, and every props key a real prop the component renders
- [ ] `binding.shown` lists the props the approved mockup renders (minimal when `mockup_path` is absent)
- [ ] `comp-section-service-area-grid` sections carry a `propsSource` binding, never literal framing props
- [ ] Shown actions follow the action-function rule with no invented closing CTA, and at most one geo surface is declared
