---
name: template-composition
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
  - key: design_evidence_path
    type: path
    description: Path to the family's approved component and design evidence consumed for shown props and visual literals.
---

# Subroutine: build/template-composition

## Purpose

Build template composition JSON for named template types (SERVICE, LOCATION, PRODUCT, etc.). Defines shared chrome zones and content area structure that all pages of that type will use.

## When to Use

Invoke during Step 4 of design-create-compositions (Round 2, parallel alongside page-composition).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `template_types` | array | Yes | Template types to compose (type, page_count, sample_page, members) (direct; batch uses `work.items`) |
| `content_path` | string | Yes | Root content deliverable directory (direct; batch reads `work.items[].content_files` sample pages instead) |
| `component_map` | object | Yes | Parsed `_component-map.json` (direct; batch reads `work.items[].component_map_path` file instead) |
| `design_tokens` | object | Yes | Design system tokens (direct; batch reads `work.items[].tokens_path` file instead) |
| `output_path` | string | Yes | Where to write template composition JSON files |
| `content_files` | list | Yes (batch) | `work.items[].content_files` list; sample page content files |
| `members` | list | Yes (batch) | `work.items[].members` list of `{ unit_id, route, source_ref }` — the complete family member list; `source_ref` is the member's writer content path. Source for `pages[]`; `null` on custom units |
| `component_map_path` | string | Yes (batch) | `work.items[].component_map_path` file (`_component-map.json`) |
| `tokens_path` | string | Yes (batch) | `work.items[].tokens_path` file (`tokens.yaml`) |
| `wireframe_path` | string | Yes (batch) | `work.items[].wireframe_path` file; canonical section list and order |
| `mockup_path` | string | No (batch, nullable) | `work.items[].mockup_path`; unused for templates (CUSTOM only, always null) |
| `photo_map_path` | string | Yes (batch, nullable) | `work.items[].photo_map_path` — pool map for per-member picks |
| `photo_notes_path` | string | No (batch, nullable) | `work.items[].photo_notes_path` — notes for alt |
| `design_evidence_path` | string | No (batch, nullable) | `work.items[].design_evidence_path`; approved component and design evidence file, read for shown props and visual literals when non-null |

## Process

### For Each Template Type:

#### Step 1: Read Wireframe + Sample Pages

**Wireframe is the section authority.** Read the `work.items[].wireframe_path` file (batch) or the wireframe for this template type (direct) to get the canonical section list and order. In batch mode the composer reads every member's `members[].source_ref` content file on create for census and completeness reference; shape sampling still reads only the 2-3 `content_files` sample pages. Then read 2-3 sample pages from `work.items[].content_files` (batch) or `content_path` (direct) to understand content depth and shape within those sections:
- What content shapes are consistent within each wireframe-defined section?
- Which wireframe sections have variable content across pages?
- What content unit patterns recur?

Section names and order come from the wireframe. Sample pages inform content shape and depth, not section structure.

#### Step 2: Define Chrome Zones

Determine the page chrome (elements outside the content area):

```json
"chrome": {
  "header": "comp-header-main",
  "footer": "comp-footer-main",
  "sidebar": null,
  "breadcrumbs": "comp-breadcrumb"
}
```

- Header: which header variant (main, minimal, transparent)
- Footer: which footer variant (full, minimal)
- Sidebar: present or null (service pages may have sidebar, blog pages typically do)
- Breadcrumbs: whether breadcrumb component is included

#### Step 3: Define Content Area Structure

Map the common content sections to components (batch: from `work.items[].component_map_path` file; direct: from `component_map` object):

```json
"contentArea": {
  "sections": [
    {
      "order": 1,
      "component": "comp-hero",
      "variant": "image",
      "content_mapping": "hero",
      "image": { "slot": "hero", "suggestion": "service-specific photo" }
    },
    {
      "order": 2,
      "component": "comp-section-service-intro",
      "variant": "base",
      "content_mapping": "service-intro"
    }
  ]
}
```

For each section:
- `content_mapping` describes how written content maps to the component (generic, not page-specific). Accepted forms: a single writer section ID, an ordered non-empty list of writer section IDs rendered in list order, or the literal `"props"` for a props-only section fed by its resolved `props`.
- Multi-source and props-only sections declare a `consumer` field for their consumer ID; a single-source section defaults to its bare source ID.
- Every content-area section carries a `binding` object (`consumer_id`, `sources`, `component`, `props` refs and literals, `shown`). `binding.props` carries exactly one key per real prop the component renders — never invent prop keys just to claim a source. When one prop consumes several sources, express it as an ordered ref list: `{ "ref": ["intro", "detail"] }`. When a heading prop binds beside a steps or rows prop from the same section, ref the heading alone as `"<source-id>#<slug>@heading"` so its value carries the heading text, not the nested steps or rows. `shown` is learned from the approved component evidence in the component map and the family's approved design, and the list applies to every `pages[]` member — it is the required-prop set for the family, replacing any sample-page inference of required fields. Every `binding.shown` prop resolves through the binding: bound in `binding.props` as a literal or a `ref` against declared `sources`, resolving non-blank (block-carried values count). A shown prop missing from `binding.props`, or resolving blank, fails `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>`. Sample-page reading still informs shape detection. Read the approved component entry (component map plus `_component-library.html`) and `work.items[].design_evidence_path` when non-null for shown props and visual literals before emitting bindings.
- A hero CTA button shown in the approved design binds the writer CTA line (`ctaText`/`ctaHref` refs to the hero source) or carries the approved literal label and target by the component's real CTA prop names. The first markdown link is never automatically the CTA; a missing CTA line is reported, never invented.
- `variant` defaults based on whether the template type typically has images.
- For each batch image slot, pick pool entries from `photo_map_path` that fit each member. Use the entry's `width` and `height` to judge fit and `photo_notes_path`, when present, to judge what the photo shows.
- Write each member's selected photo in `{ slot, by_page: { "<unit_id>": { media_path, alt } } }`. In batch, prefix the entry's `output_path` with `/` for `media_path` and draw `alt` from the photo notes when available. Use `pages[]` member unit IDs as keys. You may use one photo for every member. Omit members without a fitting photo and leave the shared scalar `media_path` as a placeholder.
- `rationale` explains why this component serves the template type and why the selected photos fit its slots and members.

Use `work.items[].tokens_path` (batch) or `design_tokens` (direct) for background/color decisions.

#### Step 3.5: Decompose Content Sections into Atoms

For each content section currently mapped to a generic prose container (for example `comp-section-content-body`):

1. Read 2-3 sample pages' content for this section from `work.items[].content_files` (batch) or `content_path` (direct)
2. Identify recurring content shapes using the canonical role vocabulary: `section-intro`, `body-prose`, `callout`, `list-items`, `faq`, `cta`, `related-links`, `child-listing`, `stats`, `process-steps`
3. Match each shape to the best component from `work.items[].component_map_path` (batch) or `_component-map.json` (direct)
4. Add a `content_atoms` array to the section object, one entry per component:

```json
"content_atoms": [
  { "role": "section-intro", "atom": "comp-block-section-label", "condition": "always" },
  { "role": "body-prose", "atom": "comp-section-content-body", "condition": "always" },
  { "role": "callout", "atom": "comp-block-callout-box", "condition": "when_present" }
]
```

Rules:
- Exactly one component ID per `atom` value (no concatenated strings)
- `condition: "always"` for shapes present in all samples; `condition: "when_present"` for shapes present in some samples
- `role` uses the canonical vocabulary; additional roles must be registered in the vocabulary manifest
- Document sample pages analyzed in the section's `rationale` field
- `content_mapping` remains the authoritative section key
- Sections already mapped to specific components (hero, faq, cta) do not need atom decomposition; only sections using generic content-body containers should be decomposed

#### Step 4: Handle Variable Sections

Some sections may be present on some pages but not others:

```json
{
  "order": 5,
  "component": "comp-section-faq",
  "variant": "base",
  "content_mapping": "faq",
  "conditional": true,
  "condition": "present_in_content"
}
```

Mark these as `conditional: true` so the development phase knows to check for content presence.

#### Step 4.5: Canonical Section Framing Binding

For each `comp-section-service-area-grid` content-area section, emit a `propsSource` binding instead of copying framing values into `props`:

```json
"propsSource": {
  "kind": "canonical",
  "source": "unit-spec-v1",
  "projection": "service-area-framing",
  "variant": "<family page-type key>"
}
```

`variant` is the family's unit-spec page-type key (`homepage`, `service-detail`, `industry-detail`, `geo-page`). Never write literal `eyebrow`, `headline`, `subhead`, or `cta` keys into the section's `props` — there is no literal escape. The finalize validator resolves the binding against `unit_spec.canonical_section_props.service-area-grid.<variant>.props` and halts with `CANONICAL_FRAMING_MISSING` when the block is absent or when `headline` or `subhead` is missing or empty; `eyebrow` is optional.

#### Step 4.6: Composition Structure Rules

One page-level rule applies to every composition, custom and template; the finalize validator's Composition Structure gate enforces it:

1. **One geo surface per page.** At most one section may carry declared role `service-area-grid` or a `dataSource.projection` in `{county-grouped-cities, location-family-routes}`.

Shown actions follow the action-function rule (kit/contracts.md Candidate Binding) wherever the approved evidence puts them; never invent a closing CTA.

#### Step 5: Write Template Composition JSON

Write to `output_path/templates/[type].json`:

```json
{
  "$schema": "template-composition-v1",
  "templateType": "SERVICE",
  "pageCount": 3,
  "pages": ["plumbing-services", "electrical-services", "hvac-services"],
  "chrome": {
    "header": "comp-header-main",
    "footer": "comp-footer-main",
    "sidebar": null,
    "breadcrumbs": "comp-breadcrumb"
  },
  "contentArea": {
    "sections": [
      {
        "order": 1,
        "component": "comp-hero",
        "variant": "image",
        "content_mapping": "hero",
        "binding": {
          "consumer_id": "hero",
          "sources": ["hero"],
          "component": "comp-hero",
          "props": {
            "heading": { "ref": "hero" },
            "body": { "ref": "hero" },
            "ctaText": { "ref": "hero" },
            "ctaHref": { "ref": "hero" }
          },
          "shown": ["heading", "body", "ctaText", "ctaHref"]
        }
      },
      {
        "order": 2,
        "component": "comp-section-specialty-body",
        "variant": "base",
        "content_mapping": "specialty-body",
        "binding": {
          "consumer_id": "specialty-body",
          "sources": ["specialty-body"],
          "component": "comp-section-specialty-body",
          "props": {
            "body": { "ref": "specialty-body" }
          },
          "shown": ["body"]
        },
        "content_atoms": [
          { "role": "section-intro", "atom": "comp-block-section-label", "condition": "always" },
          { "role": "body-prose", "atom": "comp-section-content-body", "condition": "always" },
          { "role": "callout", "atom": "comp-block-callout-box", "condition": "when_present" }
        ]
      }
    ]
  }
}
```

`pages` is the authoritative family membership: every member's writer `units[].unit_id`, copied from the unit's `members` list (batch) or `template_types[].members` (direct). `content_files` remains the 2-3 shape samples only and never lists the family. `pageCount` equals `pages.length`.

Each emitted `binding` applies to every `pages[]` member; the finalize validator runs the candidate-binding check against the binding on every member page.

## Output

One template composition JSON file per template type at `output_path/templates/[type].json`.

## Validation

- [ ] Every template type in the batch has a composition JSON written
- [ ] `pages[]` lists every `unit_id` from the unit's `members` list, and `pageCount` equals `pages.length`
- [ ] Chrome zones reference valid components
- [ ] Content area sections reference valid components from `_component-map.json`
- [ ] Section ordering is sequential
- [ ] Variable sections marked as `conditional: true`
- [ ] Content mappings are generic (template-level, not page-specific) and each section declares exactly one content authority (`content_mapping` ID or ordered ID list, `content_mapping: "props"`, or `dataSource`)
- [ ] Every content-area section carries a `binding` object keyed by its consumer ID, with every `props` ref (or ref-list element) resolving to a source declared in `binding.sources`, and every props key a real prop the component renders
- [ ] `binding.shown` is learned from the approved component evidence and the family's approved design and applies to every `pages[]` member
- [ ] Content atoms reference valid components from `_component-map.json`
- [ ] Content atom roles use canonical vocabulary or are registered in the vocabulary manifest
- [ ] Sections already mapped to specific components (hero, faq, cta) do not get redundant `content_atoms`
- [ ] `comp-section-service-area-grid` sections carry a `propsSource` binding, never literal framing props
- [ ] Shown actions follow the action-function rule with no invented closing CTA
- [ ] At most one geo surface per page

