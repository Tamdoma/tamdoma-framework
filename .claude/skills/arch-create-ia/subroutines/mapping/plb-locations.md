# Subroutine: mapping/plb-locations

## Purpose

Map location structure and service hierarchy for Physical Location Businesses.

## When to Use

Invoke during PLB Branch (Steps PLB-1 through PLB-3) of arch-create-ia.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `headquarters_address` | string | Yes | Main location address |
| `location_addresses` | array | Yes | All physical locations |
| `service_categories` | array | Yes | 3-5 primary categories |
| `services_per_location` | object | Yes | Services offered per location |
| `competitive_services` | array | No | Services needing location-specific pages |
| `category_hub_pages` | boolean | No | Default `false`. When true, create category hub pages at `/services/<category>/` |

## Process

### PLB-1: Identify Location Structure

Count physical locations and determine structure:
- Single location: Simpler IA, no /locations/ hub
- Multi-location: Need /locations/ hub, individual location pages

### PLB-2: Map Service Hierarchy

Group services into 3-5 categories:
```
Services Hub
├── Category A
│   ├── Service 1
│   └── Service 2
├── Category B
│   └── Service 3
└── Category C
    ├── Service 4
    └── Service 5
```

**CRITICAL - Category Pages Rule:**

When `category_hub_pages = false` (default):
- Categories are **navigation/taxonomy groupings only** — they are NOT pages
- Categories have NO URLs
- Categories do NOT appear in page counts or site tree diagram
- Categories appear only in `navigation.md` as non-clickable headers
- Each service becomes a page at `/services/[service-slug]/` (flat structure)

When `category_hub_pages = true`:
- Create category hub pages at `/services/[category-slug]/` (CUSTOM template)
- Services remain at `/services/[service-slug]/` (flat URLs, NOT nested)
- Category pages ARE counted in CUSTOM total

**Anti-pattern:** Do NOT create `/services/[category]/[service]/` URLs. Services are always direct children of `/services/` regardless of whether category hubs exist.

### PLB-3: Identify Important Services

For competitive markets, create SERVICE-LOCATION pages:
- Example: `/services/botox/summit-nj/`
- 3-level URL allowed for these combo pages
- Ask: "Are there important services needing location-specific pages?"

### Template Assignment

| Template | Purpose | Example URL | pageType |
|----------|---------|-------------|----------|
| LOCATION | Individual storefront | /locations/summit-nj/ | LOCATION |
| SERVICE | Service description | /services/botox/ | SERVICE |
| SERVICE-LOCATION | Service + city combo | /services/botox/summit-nj/ | SERVICE-LOCATION |

### Keyword Assignment

- Location pages: `[business type] in [city]`
  - Example: "med spa in Summit NJ"
- Service pages: `[service name]`
  - Example: "botox treatments"
- SERVICE-LOCATION: `[service] [city]`
  - Example: "botox Summit NJ"

## Output

Returns:
- Location count and structure
- Service hierarchy
- SERVICE-LOCATION pages (if applicable)
- Template assignments
- pageType assignments per template
- Keyword targets

## Validation

- [ ] All locations identified
- [ ] Services grouped into 3-5 categories
- [ ] Competitive services flagged
- [ ] Templates assigned correctly
- [ ] Keywords follow format
