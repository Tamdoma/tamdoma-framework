---
version: "2.0.0"
skill: arch-create-ia
bindings:
  - path: libraries/geo-hierarchy-guide.md
  - path: libraries/location-page-guide.md
  - path: libraries/content-hub-guide.md
  - path: libraries/national-keyword-guide.md
  - path: libraries/industry-page-guide.md
  - path: libraries/ecommerce-ia-guide.md
  - path: libraries/product-page-guide.md
---

# IA Quick Reference

Default-loaded context. Load `libraries/*` files only when deeper reference is needed.

## Process Kit per Route

| Route | Checklist |
|-------|-----------|
| `default` | `kit/process-local.md` |
| `national-brand` | `kit/process-national.md` |
| `ecommerce` | `kit/process-ecommerce.md` |

Add `kit/process-ecommerce-addon.md` on `default` or `national-brand` when the business records show online product sales.

## Keyword Patterns

Every scope follows Keyword Ownership and Keyword Cells in `kit/contracts.md`.

## Quality Criteria (All Scopes)

**Good IA:**
- Primary value proposition pages are first in navigation
- Clear hierarchy with consistent depth
- Every content page has a target keyword; every page has an assigned template type (FUNCTIONAL/SECONDARY pages may carry "-" as their keyword)
- Internal linking supports SEO (cross-links, breadcrumbs)
- No orphaned pages (every page reachable from nav)

**Bad IA:**
- Flat structure with no logical grouping
- Inconsistent URL patterns
- Missing pages for key business offerings
- Pages targeting the same keyword (cannibalization)
- Placeholder or generic content in architecture

## Common Gotchas

1. **Local: Services before Locations in nav** — Locations come first when the site has more than one office city
2. **National: no content hub** — National sites need pillar-spoke architecture
3. **E-commerce: flat product listing** — Products need category hierarchy
4. **Addon: shop displacing primary nav** — Shop is additive, not primary
5. **All scopes: duplicate URLs** — each route appears once in the tree. Read the route column before finalizing and fix any repeat.

## When To Load Full Libraries

| Library | Load When |
|---------|-----------|
| `geo-hierarchy-guide.md` | Local — geo pages under office landing pages |
| `location-page-guide.md` | Local — office landing page structure |
| `content-hub-guide.md` | National — pillar-spoke design |
| `national-keyword-guide.md` | National — topical authority keywords |
| `industry-page-guide.md` | National B2B — industry verticals |
| `ecommerce-ia-guide.md` | E-commerce — catalog taxonomy |
| `product-page-guide.md` | E-commerce — product page structure |
