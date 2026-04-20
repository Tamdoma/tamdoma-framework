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

Returns:
- Template type list with counts
- Sections per template type
- Wireframe files needed
- Navigation structure
- Business type context

## Validation

- [ ] IA deliverable read successfully
- [ ] All template types identified
- [ ] Sections extracted per type
- [ ] Wireframe files mapped
- [ ] Navigation structure captured
- [ ] Business type identified
