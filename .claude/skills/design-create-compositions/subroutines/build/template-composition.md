# Subroutine: build/template-composition

## Purpose

Build template composition JSON for named template types (SERVICE, LOCATION, PRODUCT, etc.). Defines shared chrome zones and content area structure that all pages of that type will use.

## When to Use

Invoke during Step 4 of design-create-compositions (Round 2, parallel alongside page-composition).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `template_types` | array | Yes | Template types to compose (type, page_count, sample_page) |
| `content_path` | string | Yes | Root content deliverable directory |
| `component_map` | object | Yes | Parsed `_component-map.json` |
| `design_tokens` | object | Yes | Design system tokens |
| `unit_specs_path` | string | No | Path to writer-copy unit specs. Required when composing `dataSource`-bound `service-area-grid` sections that need writer-owned framing props. |
| `output_path` | string | Yes | Where to write template composition JSON files |

## Process

### For Each Template Type:

#### Step 1: Read Wireframe + Sample Pages

**Wireframe is the section authority.** Read the wireframe for this template type to get the canonical section list and order. Then read 2-3 sample pages to understand content depth and shape within those sections:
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

Map the common content sections to components:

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
- `content_mapping` describes how written content maps to the component (generic, not page-specific)
- `variant` defaults based on whether the template type typically has images
- `rationale` explains why this component serves this template type

#### Step 3.5: Decompose Content Sections into Atoms

For each content section currently mapped to a generic prose container (for example `comp-section-content-body`):

1. Read 2-3 sample pages' content for this section
2. Identify recurring content shapes using the canonical role vocabulary: `section-intro`, `body-prose`, `callout`, `list-items`, `faq`, `cta`, `related-links`, `child-listing`, `stats`, `process-steps`
3. Match each shape to the best component from `_component-map.json`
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

#### Step 4.5: Canonical Section Framing Hydration

For each `comp-section-service-area-grid` content-area section with `dataSource`, read the writer-copy unit spec named by `unit_specs_path` and find the named-prop block at `unit_spec.canonical_section_props.<section_id>.<template_type>.props`. Copy `eyebrow`, `headline`, `subhead`, and optional `cta` into the section's `props` field before writing JSON.

If the unit-spec block is absent, write the section without `props`. Do not synthesize fallback framing copy. The finalize validator's Canonical Section Coherence gate halts with `CANONICAL_FRAMING_MISSING`.

#### Step 5: Write Template Composition JSON

Write to `output_path/templates/[type].json`:

```json
{
  "$schema": "template-composition-v1",
  "templateType": "SERVICE",
  "pageCount": 8,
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
        "content_mapping": "hero"
      },
      {
        "order": 2,
        "component": "comp-section-specialty-body",
        "variant": "base",
        "content_mapping": "specialty-body",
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

## Output

One template composition JSON file per template type at `output_path/templates/[type].json`.

## Validation

- [ ] Every template type in the batch has a composition JSON written
- [ ] Chrome zones reference valid components
- [ ] Content area sections reference valid components from `_component-map.json`
- [ ] Section ordering is sequential
- [ ] Variable sections marked as `conditional: true`
- [ ] Content mappings are generic (template-level, not page-specific)
- [ ] Content atoms reference valid components from `_component-map.json`
- [ ] Content atom roles use canonical vocabulary or are registered in the vocabulary manifest
- [ ] Sections already mapped to specific components (hero, faq, cta) do not get redundant `content_atoms`
- [ ] Background rhythm is consistent with CUSTOM page compositions

