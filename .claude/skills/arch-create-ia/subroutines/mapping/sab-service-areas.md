# Subroutine: mapping/sab-service-areas

## Purpose

Map service areas and service hierarchy for Service Area Businesses.

## When to Use

Invoke during SAB Branch (Steps SAB-1 through SAB-4) of arch-create-ia.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `base_location` | string | Yes | Where business is physically based |
| `service_areas` | array | Yes | Counties/regions served |
| `service_categories` | array | Yes | 3-5 primary categories |
| `services_per_category` | object | Yes | Services by category |
| `competitive_services` | array | No | Services needing area-specific pages |
| `category_hub_pages` | boolean | No | Default `false`. When true, create category hub pages at `/services/<category>/` |

## Process

### SAB-1: Identify Base Location

Base location goes in parentheses in keywords:
- Example: "plumber Somerset County (Franklin Township)"

This is where the business is physically located.

### SAB-2: Determine Service Areas

Map service areas to PARENT GEO level (county, not city):
- WRONG: Target individual cities
- RIGHT: Target county, mention cities within

Reference: `libraries/geo-hierarchy-guide.md`

**Example:**
```
Service Areas Hub
├── Somerset County
│   └── (Covers: Franklin Twp, Hillsborough, Bridgewater...)
├── Middlesex County
│   └── (Covers: Edison, New Brunswick, Piscataway...)
└── Union County
    └── (Covers: Scotch Plains, Westfield, Summit...)
```

### SAB-3: Map Service Hierarchy

Same as PLB but without location-specific service pages by default:
```
Services Hub
├── Emergency Services
│   ├── Drain Cleaning
│   └── Water Heater Repair
├── Installation
│   └── Water Heater Installation
└── Maintenance
    └── Annual Inspection
```

**Category Pages Rule:**

When `category_hub_pages = false` (default):
- Categories are **navigation/taxonomy groupings only** — they are not pages
- Categories have no URLs
- Categories do not appear in page counts or site tree diagram
- Categories appear only in `navigation.md` as non-clickable headers
- Each service becomes a page at `/services/[service-slug]/` (flat structure)

When `category_hub_pages = true`:
- Create category hub pages at `/services/[category-slug]/` (CUSTOM template)
- Services remain at `/services/[service-slug]/` (flat URLs, NOT nested)
- Category pages ARE counted in CUSTOM total

**Anti-pattern:** Do NOT create `/services/[category]/[service]/` URLs. Services are always direct children of `/services/` regardless of whether category hubs exist.

### SAB-4: Identify Important Services

For competitive markets, create SERVICE-AREA-COMBO pages:
- Example: `/services/drain-cleaning/somerset-county/`
- 3-level URL allowed for these combo pages

### Template Assignment

| Template | Purpose | Example URL | pageType |
|----------|---------|-------------|----------|
| SERVICE-AREA | County/region page | /service-areas/somerset-county/ | SERVICE-AREA |
| SERVICE | Service description | /services/drain-cleaning/ | SERVICE |
| SERVICE-AREA-COMBO | Service + county | /services/drain-cleaning/somerset-county/ | SERVICE-AREA-COMBO |

### Keyword Assignment

- Service Area pages: `[business type] [county] ([base location])`
  - Example: "plumber Somerset County (Franklin Township)"
- Service pages: `[service name]`
  - Example: "drain cleaning"
- SERVICE-AREA-COMBO: `[specific service] [county] ([base location])`
  - Example: "drain cleaning Somerset County (Franklin Township)"

## Output

Returns:
- Base location identified
- Service areas at county level
- Service hierarchy
- SERVICE-AREA-COMBO pages (if applicable)
- Template assignments
- pageType assignments per template
- Keyword targets

## Validation

- [ ] Base location identified
- [ ] Service areas at PARENT GEO (county, not city)
- [ ] Services grouped into 3-5 categories
- [ ] Competitive services flagged
- [ ] Keywords include base location in parentheses
