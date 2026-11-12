---
version: "1.0.0"
scope: local
skill: arch-create-ia
purpose: Full local business IA process (PLB + SAB branches)
---

# Local Business IA Process

## Business Type Detection

Before starting, determine the business type using `subroutines/detection/business-type.md`.

## PLB Branch: Physical Location Business

### PLB-1. Identify Location Structure

Count physical locations. Determine if single or multi-location.

### PLB-2. Map Service Hierarchy

Group services into 3-5 categories. Each service becomes a page.

**Category Pages Rule:**
- When `category_hub_pages = false` (default): Categories are **navigation groupings only**. No `/services/<category>/` URLs are created. Services are direct children of `/services/`.
- When `category_hub_pages = true`: Create category hub pages at `/services/<category>/`. Services remain at `/services/<service>/` (flat URLs, not nested under categories).

### PLB-3. Identify Important Services

Ask: "Are there important services needing location-specific pages?"
Create SERVICE-LOCATION pages for competitive markets (3-level URLs).

### PLB-4. Assign Template Types

- **CUSTOM**: Locations hub, Services hub, About, Contact (5-7 max; exception: if `category_hub_pages = true`, category hubs also count as CUSTOM and may exceed 7)
- **LOCATION**: Individual location pages (physical storefronts)
- **SERVICE**: Individual service pages
- **SERVICE-LOCATION**: Service + city combo (3-level URL)
- **SECONDARY**: Privacy, Terms

### PLB-5. Assign Target Keywords

- Location pages: `[business type] in [city]` (e.g., "med spa in Summit NJ")
- Service pages: `[service name]`
- SERVICE-LOCATION: `[service] [city]` (e.g., "botox Summit NJ")

### PLB-6. Design Navigation

1. Home
2. **Locations** (dropdown with all locations) — top priority
3. Services (dropdown)
4. About
5. Contact (CTA)

Locations come **before** Services in navigation.

---

## SAB Branch: Service Area Business

### SAB-1. Identify Base Location

Determine where the business is physically located (goes in parentheses in keywords).

### SAB-2. Determine Service Areas

Map service areas to PARENT GEO level (county, not city).
See `libraries/geo-hierarchy-guide.md` for full rules.

### SAB-3. Map Service Hierarchy

Group services into 3-5 categories. Each service becomes a page.

**Category Pages Rule:**
- When `category_hub_pages = false` (default): Categories are **navigation groupings only**. No `/services/<category>/` URLs are created. Services are direct children of `/services/`.
- When `category_hub_pages = true`: Create category hub pages at `/services/<category>/`. Services remain at `/services/<service>/` (flat URLs, not nested under categories).

### SAB-4. Identify Important Services

Ask: "Are there services needing area-specific pages?"
Create SERVICE-AREA-COMBO pages for competitive markets (3-level URLs).

### SAB-5. Assign Template Types

- **CUSTOM**: Service Areas hub, Services hub, About, Contact (5-7 max; exception: if `category_hub_pages = true`, category hubs also count as CUSTOM and may exceed 7)
- **SERVICE-AREA**: County/region pages
- **SERVICE**: Individual service pages
- **SERVICE-AREA-COMBO**: Service + county combo (3-level URL)
- **SECONDARY**: Privacy, Terms

### SAB-6. Assign Target Keywords

- Service Area pages: `[business type] [county] ([base location])`
  - Example: "plumber Somerset County (Franklin Township)"
- Service pages: `[service name]`
- SERVICE-AREA-COMBO: `[specific service] [county] ([base location])`
  - Example: "drain cleaning Somerset County (Franklin Township)"

### SAB-7. Design Navigation

1. Home
2. **Service Areas** (dropdown with all areas) — top priority
3. Services (dropdown)
4. About
5. Contact (CTA)

Service Areas come **before** Services in navigation.

---

## Common Steps (Both Types)

### 3. Create URL Structure

Invoke `subroutines/structure/url-design.md`.
All URLs max 2 levels except combo pages (3 levels allowed).

### 4. Build Tree Diagram

Invoke `subroutines/output/site-tree-diagram.md`.
Format: `[emoji] Page Name | /url/ | TYPE | pageType | "keyword"`

Note: Sections are documented separately in the page detail tables, not in the tree diagram.

### 5. Validate Against Checklist

Run through all validation items from `kit/contracts.md` before completion.

## Validation Checklist — Local Scope

### Common
- [ ] Both architecture.md AND navigation.md created
- [ ] All frontmatter fields populated
- [ ] Every page has exactly one template type
- [ ] All URLs max 2 levels (exception: combo pages = 3 levels)
- [ ] No duplicate URLs
- [ ] CUSTOM pages <= 7 (exception: may exceed if `category_hub_pages = true`)
- [ ] Every page has sections listed
- [ ] Navigation.md URLs match architecture.md
- [ ] Handoff Notes included
- [ ] No placeholder text remains
- [ ] Site Tree Diagram included in deliverable
- [ ] Tree diagram uses correct emojis per `kit/contracts.md`
- [ ] Home page uses 🏠 with HOME type (not CUSTOM)

### Category Hub Validation
- [ ] If `category_hub_pages = false`: No `/services/<category>/` URLs exist
- [ ] If `category_hub_pages = false`: Categories do not appear in the site tree diagram
- [ ] If `category_hub_pages = false`: Service URLs are flat
- [ ] If `category_hub_pages = true`: Category hub pages exist and are counted in CUSTOM total

### PLB-Specific
- [ ] Locations appears before Services in navigation
- [ ] Location keywords: `[business type] in [city]`
- [ ] Each location has physical address

### SAB-Specific
- [ ] Service Areas appears before Services in navigation
- [ ] Service areas target PARENT GEO (county, not city)
- [ ] Service Area keywords include base location in parentheses

## Quality Criteria

### Good PLB Architecture
- Locations prominently featured (top of nav)
- Each location = actual physical address
- Keywords target city where store is located
- Location pages mention surrounding areas for wider reach

### Bad PLB Architecture
- Services before Locations in nav
- Location pages targeting county (should use city)
- Missing physical addresses on location pages

### Good SAB Architecture
- Service Areas prominently featured (top of nav)
- Areas target county level (parent geo)
- Keywords include base location: "plumber Somerset County (Franklin Township)"
- Service Area pages list cities covered

### Bad SAB Architecture
- Services before Service Areas in nav
- Service areas targeting city level (should target county)
- Missing base location in parentheses
- Service areas same as physical location (should be one level up)
