# Subroutine: structure/url-design

## Purpose

Design URL hierarchy following SEO best practices and depth limits for all scopes.

## When to Use

Invoke during Common Steps (Step 3) of the IA process for any scope.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pages` | array | Yes | All pages from mapping phase |
| `scope` | string | Yes | LOCAL, NATIONAL, or ECOMMERCE |
| `business_type` | string | Conditional | PLB or SAB (required if scope=LOCAL) |
| `max_depth` | number | No | Override max URL depth (default: per scope rules) |

## Process

Routes are written in the form the project's URL policy serves (the `fileUrl` form — slash-free for the kit default `never`+`file`, root `/`); for an existing project, read the policy from `<project_root>/.build-published.json`.

### URL Depth Rules by Scope

**Local (max_depth: 2, exception: 3):**
- `/locations/summit-nj` ✓ (2 levels)
- `/services/botox` ✓ (2 levels)
- `/services/botox/summit-nj` ✓ (3 levels — combo page exception)

**National (max_depth: 3, exception: 4):**
- `/solutions/project-management` ✓ (2 levels)
- `/resources/productivity/remote-work-tips` ✓ (3 levels)
- `/resources/productivity/guides/time-management` ✓ (4 levels — deep resource exception)

**E-commerce (max_depth: 3, exception: 4-5):**
- `/shop/electronics` ✓ (2 levels)
- `/shop/electronics/laptops` ✓ (3 levels)
- `/shop/electronics/laptops/gaming` ✓ (4 levels — deep catalog)
- `/products/macbook-pro-16` ✓ (2 levels — flat product URL)

### URL Format Guidelines

**Slugs:**
- Lowercase
- Hyphens between words
- No underscores
- No trailing numbers unless meaningful

**Examples:**
- `/services/laser-hair-removal` ✓
- `/services/Laser_Hair_Removal` ✗
- `/services/laser-hair-removal-1` ✗

### Hub Pages

Create hub pages for groupings:
- `/locations` — Lists all physical locations (Local PLB)
- `/service-areas` — Lists all service areas (Local SAB)
- `/services` — Lists all services (Local)
- `/solutions` — Lists all solutions (National)
- `/industries` — Lists all industry pages (National B2B)
- `/resources` or `/blog` — Content hub (National)
- `/shop` — Product catalog root (E-commerce)
- `/collections` — Curated collections (E-commerce)
- `/guides` — Buying guides hub (E-commerce)

Hub pages are CUSTOM template type.

### E-commerce URL Patterns

| Pattern | Example | Scope |
|---------|---------|-------|
| `/shop/[department]` | `/shop/electronics` | Department page |
| `/shop/[dept]/[category]` | `/shop/electronics/laptops` | Category page |
| `/products/[slug]` | `/products/macbook-pro-16` | Product (flat) |
| `/shop/[dept]/[cat]/[product]` | `/shop/electronics/laptops/macbook-pro` | Product (hierarchical) |
| `/collections/[slug]` | `/collections/summer-sale` | Collection page |
| `/brands/[slug]` | `/brands/apple` | Brand page |
| `/guides/[slug]` | `/guides/best-laptops-for-students` | Buying guide |
| `/compare/[slug]` | `/compare/macbook-vs-thinkpad` | Comparison page |

**Category Hub Pages (Only When `category_hub_pages = true` — Local scope):**
- Create additional pages at `/services/[category-slug]` for each service category
- These are CUSTOM template type
- Services remain at `/services/[service-slug]` (not nested under category URLs)

**Default Behavior (`category_hub_pages = false` — Local scope):**
- No `/services/[category]` URLs exist
- Categories are visual groupings on the `/services` hub page and in navigation
- Categories are not pages and have no URLs

### URL Uniqueness

Check for duplicates:
```javascript
const urls = pages.map(p => p.url);
const duplicates = urls.filter((url, i) => urls.indexOf(url) !== i);
if (duplicates.length > 0) {
  throw new Error(`Duplicate URLs: ${duplicates.join(', ')}`);
}
```

### SEO Considerations

- Include target keyword in URL where natural
- Keep URLs short but descriptive
- Avoid stop words unless necessary
- Match URL to page title intent
- E-commerce: prefer shorter URLs for products (flat over deep hierarchical when catalog is small)

## Output

Returns:
- Complete URL list
- URL depth verification (per scope rules)
- Duplicate check results

## Validation

- [ ] All URLs within max depth for scope
- [ ] No duplicate URLs
- [ ] All slugs lowercase with hyphens
- [ ] Hub pages created for groupings
- [ ] URLs match page intent
- [ ] E-commerce: product URL strategy consistent (flat or hierarchical, not mixed)
