# Schema & Structured Data Validation Guide

## Purpose

Verify JSON-LD structured data is present, valid, and complete for rich results eligibility.

## Schema Types to Check

### Business Schema (Homepage Required)

For local businesses, use the most specific LocalBusiness subtype (e.g., `Electrician`, `Dentist`). This serves as both the business entity and organization schema.

**Note:** Generic `Organization` schema is only needed for non-local businesses (corporations, nonprofits). For local service businesses, LocalBusiness subtypes provide richer semantic data. See **Canonical LocalBusiness Subtypes Reference** below.

### LocalBusiness (For Local Businesses)

**Important:** Use the most specific Schema.org subtype instead of generic `LocalBusiness`. See **Canonical LocalBusiness Subtypes Reference** below for the full categorized list.

| Field | Required | Severity if Missing |
|-------|----------|-------------------|
| @type | Yes | Critical (must be specific subtype) |
| name | Yes | High |
| address | Yes | High |
| telephone | Recommended | Medium |
| openingHours | Recommended | Medium |
| geo (coordinates) | Recommended | Medium |
| priceRange | Recommended | Low |

### Article (Blog Posts)

| Field | Required | Severity if Missing |
|-------|----------|-------------------|
| @type | Yes | Critical |
| headline | Yes | High |
| datePublished | Yes | High |
| author | Yes | High |
| image | Recommended | Medium |
| dateModified | Recommended | Low |
| publisher | Recommended | Medium |

### FAQ (FAQ Pages)

| Field | Required | Severity if Missing |
|-------|----------|-------------------|
| @type: FAQPage | Yes | Critical |
| mainEntity | Yes | High |
| Question.name | Yes | High |
| Question.acceptedAnswer | Yes | High |

### BreadcrumbList (All Pages)

| Field | Required | Severity if Missing |
|-------|----------|-------------------|
| @type | Yes | Critical |
| itemListElement | Yes | High |
| ListItem.position | Yes | High |
| ListItem.name | Yes | High |
| ListItem.item | Yes | High |

### Product (E-commerce)

| Field | Required | Severity if Missing |
|-------|----------|-------------------|
| @type | Yes | Critical |
| name | Yes | High |
| image | Yes | High |
| offers | Yes | High |
| offers.price | Yes | High |
| offers.priceCurrency | Yes | High |
| offers.availability | Recommended | Medium |

## Detection Methods

### Live Site
```
1. Load `_shared/subroutines/connectors/browser-automation.md`, navigate through `connectors/browser-automation`, and inspect the rendered HTML
2. Search for <script type="application/ld+json">
3. Parse JSON and validate against schema requirements
4. For each page with @id references, verify the referenced @id entity exists on the same page
5. Check that @graph is used when multiple schema blocks are present on one page
6. Verify organization @id is consistent across all pages (should always be [Home_URL]#organization)
```

### Codebase
```bash
# Find all JSON-LD scripts
grep -r "application/ld\+json" src/ --include="*.astro" --include="*.svelte"

# Find schema helper components
grep -r "@context.*schema.org" src/

# Check for self-contained schemas
# 4. For each page with @id references, verify the referenced @id entity exists on the same page
# 5. Check that @graph is used when multiple schema blocks are present on one page
# 6. Verify organization @id is consistent across all pages (should always be [Home_URL]#organization)
```

## Validation Checklist

For each schema found:

- [ ] Valid JSON (no syntax errors — validate with `JSON.parse()` or `jq` after placeholder substitution)
- [ ] @context is "https://schema.org"
- [ ] @type is valid schema.org type
- [ ] All required fields present
- [ ] Field values are not empty/placeholder
- [ ] URLs are absolute (not relative)
- [ ] Images exist and are accessible
- [ ] Dynamic values are JSON-encoded (escaped `"`, `\`, `/`, control chars per RFC 8259)
- [ ] No unescaped `</script>` sequences in JSON-LD string values (must be `<\/script>`)

### Self-Contained Page Rule

Every page that uses `@id` references must include the referenced entity on the same page. For correct template patterns, see `subroutines/planning/schema-recommendation.md`.

- [ ] Organization/Business entity present on every page that references it via `@id`
- [ ] All `@id` references resolve to an entity defined on the same page
- [ ] Organization `@id` is consistent across all pages (`[Home_URL]#organization`)
- [ ] No bare `@id` pointing to a different page without the entity also being defined locally
- [ ] `@graph` array used when multiple entities are on one page

## Common Issues

| Issue | Severity | Impact |
|-------|----------|--------|
| Missing JSON-LD entirely | High | No rich results eligibility |
| Invalid JSON syntax | Critical | Schema not recognized |
| Missing required fields | High | Rich results may not display |
| Placeholder content | High | Misleading information |
| Wrong @type for page | Medium | Incorrect rich result |
| Relative URLs in schema | Medium | May not resolve correctly |
| Cross-page `@id` reference (dangling) | High | Referenced entity invisible to Google |
| Missing organization entity on service page | High | Provider info not associated with service |
| Bare `@id` without same-page definition | Medium | Entity link not resolvable |
| Inconsistent `@id` for same entity across pages | Medium | Entity fragmentation in knowledge graph |

## Recommendations Format

```markdown
#### [SCHEMA-001] Missing Business Schema on Homepage
- **Location:** `/` (homepage)
- **Issue:** No LocalBusiness subtype schema found
- **Evidence:** No `<script type="application/ld+json">` with specific LocalBusiness subtype
- **Impact:** Business information not displayed in Knowledge Panel
- **Recommendation:** Add specific LocalBusiness subtype (e.g., Plumber, Dentist) with name, url, address, geo
- **Implementation Skill:** dev-build-astro

#### [SCHEMA-002] Invalid JSON-LD Syntax
- **Location:** `/about`
- **Issue:** JSON parse error in structured data
- **Evidence:**
  ```json
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Acme Plumbing"  // <-- Missing comma
    "url": "https://acme.com"
  }
  ```
- **Impact:** Schema completely ignored by search engines
- **Recommendation:** Fix JSON syntax (add missing comma)
- **Implementation Skill:** dev-build-astro

#### [SCHEMA-003] Dangling Cross-Page @id Reference
- **Location:** `/services/electrical-panels/`
- **Issue:** Service schema references `provider: { @id: "https://example.com/#organization" }` but no entity with that @id exists on this page
- **Evidence:**
  ```json
  {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": "Electrical Panel Upgrades",
    "provider": { "@id": "https://example.com/#organization" }
  }
  ```
- **Impact:** Google cannot resolve the provider reference; service not linked to business entity
- **Recommendation:** Add compact organization schema to this page in a `@graph` array alongside the Service schema, using the same @id
- **Implementation Skill:** dev-build-astro

#### [SCHEMA-004] Inconsistent @id for Organization Entity
- **Location:** `/services/plumbing/`
- **Issue:** Organization uses `@id: "https://example.com/services/plumbing/#organization"` instead of canonical `@id: "https://example.com/#organization"`
- **Evidence:**
  ```json
  {
    "@type": "Plumber",
    "@id": "https://example.com/services/plumbing/#organization"
  }
  ```
- **Impact:** Creates a separate entity in knowledge graphs instead of reinforcing the canonical organization
- **Recommendation:** Use `[Home_URL]#organization` as the @id on all pages
- **Implementation Skill:** dev-build-astro
```

## Canonical LocalBusiness Subtypes Reference

Use the most specific Schema.org subtype instead of generic `LocalBusiness`:

| Category | Specific Subtypes |
|----------|-------------------|
| HomeAndConstructionBusiness | Electrician, Plumber, HVACBusiness, RoofingContractor, GeneralContractor, Locksmith, MovingCompany |
| HealthAndBeautyBusiness | BeautySalon, DaySpa, HairSalon, NailSalon, MedicalSpa |
| AutomotiveBusiness | AutoRepair, AutoBodyShop, AutoDealer |
| ProfessionalService | Attorney, Accountant, Notary |
| MedicalBusiness | Dentist, Physician, Optician |
| FoodEstablishment | Restaurant, Bakery, BarOrPub, CafeOrCoffeeShop |
| Store | HardwareStore, HomeGoodsStore, PetStore |

> **Validation Note:** This is an example list of common subtypes. Always validate your chosen type against [schema.org/LocalBusiness](https://schema.org/LocalBusiness). If unsure whether a type exists, use a broader parent type (e.g., `ProfessionalService` instead of a guessed subtype).

Full list: https://schema.org/LocalBusiness

---

## Testing Tools

Recommend these tools in the report:
- [Google Rich Results Test](https://search.google.com/test/rich-results)
- [Schema.org Validator](https://validator.schema.org/)
