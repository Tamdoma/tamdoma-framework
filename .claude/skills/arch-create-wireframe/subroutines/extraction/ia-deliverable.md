---
name: ia-deliverable
parent_skill: arch-create-wireframe
inputs:
  required:
  - key: ia_path
    type: path
    description: Path to IA deliverable (architecture.md)
  - key: navigation_path
    type: path
    description: Path to navigation structure file
  - key: business_type
    type: string
    description: Business type (PLB, SAB, B2B, B2C, ECOMMERCE)
  - key: output_path
    type: path
    description: Where to write wireframe deliverables
  optional:
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (determines which section pattern library to reference)
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon. Loads ecommerce section patterns additionally.
  - key: user_goals_path
    type: path
    description: Path to user goals/objectives file
  - key: user_audience_path
    type: path
    description: Path to user audience file
  - key: industry
    type: string
    description: Industry vertical - used by research subroutine for competitor discovery
  - key: niche
    type: string
    description: Niche within industry - refines competitor search queries
  - key: max_competitors_per_template
    type: number
    description: 'Max competitor URLs to analyze per template type (default: 3)'
  - key: max_total_research_pages
    type: number
    description: 'Max total browser pages across all templates (default: 15)'
  - key: media_path
    type: path
    description: Path to user-provided photos directory (informational only - wireframes no longer annotate photo slots)
outputs_written:
  - path: "[ia_sections_path]"
    description: "Normalized IA sections at context/architecture/[project]/unit-specs/ia-sections.yaml"
---

# Subroutine: extraction/ia-deliverable

## Purpose

Read and extract template types and sections from IA deliverable.

## When to Use

Invoke during Step 2 of arch-create-wireframe.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `ia_path` | string | Yes | Path to architecture.md |
| `navigation_path` | string | Yes | Path to navigation.md |

## Process

### Read IA Deliverable

Extract from architecture.md:

**1. Template Types:**
```markdown
| Template | Count |
|----------|-------|
| CUSTOM | 5 |
| LOCATION | 2 |
| SERVICE | 12 |
| SERVICE-LOCATION | 0 |
```

**2. Sections per Template:**
```markdown
## HOME Template

Sections:
- Hero
- Services Overview
- Trust Indicators
- Testimonials
- CTA
- Footer
```

For each extracted section, also emit a normalized `section_key` by converting the section label to lowercase kebab-case. The key is the stable lookup value used later when a wireframe section declares `source_tier: ia_extraction`.

**3. Target Keywords:**
Extract keywords for context in wireframe creation.

### Identify Wireframes Needed

Map template types to wireframe files:

| Template Type | Wireframe File | Count |
|---------------|----------------|-------|
| CUSTOM (about) | `about.md` | 1 |
| CUSTOM (contact) | `contact.md` | 1 |
| LOCATION | `location.md` | N |
| SERVICE | `service.md` | N |
| SERVICE-LOCATION | `service-location.md` | N |

### Extract Navigation Structure

From navigation.md, extract:
- Primary nav items
- Dropdown structure
- CTA placement

### Business Type Context

Identify if PLB or SAB for template variations:
- PLB: LOCATION template for storefronts
- SAB: SERVICE-AREA template for coverage areas

## Output

Persist normalized sections to `context/architecture/[project]/unit-specs/ia-sections.yaml` in the shape `templates.<TYPE>.sections[].{name,section_key}`.

Returns:
- Template type list with counts
- Sections per template type, including `{ name, section_key }` for every section
- Wireframe files needed
- Navigation structure
- Business type context

## Validation

- [ ] IA deliverable read successfully
- [ ] All template types identified
- [ ] Sections extracted per type with normalized `section_key` values
- [ ] Wireframe files mapped
- [ ] Navigation structure captured
- [ ] Business type identified
