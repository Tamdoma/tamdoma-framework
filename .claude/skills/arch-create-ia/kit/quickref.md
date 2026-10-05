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

## Scope Detection Decision Tree

```
1. Does the business sell products online as its PRIMARY revenue model?
   YES → ECOMMERCE scope
   NO → continue

2. Does the business serve customers at physical locations OR travel to customers locally?
   YES → LOCAL scope (detect PLB vs SAB via detection/business-type)
   NO → continue

3. Does the business serve a national/multi-region audience without physical customer-facing locations?
   YES → NATIONAL scope (detect B2B vs B2C via detection/business-model)
   NO → ask user for clarification

4. Regardless of primary scope: does the business also sell products online?
   YES → set has_ecommerce = true (load process-ecommerce-addon.md)
   NO → has_ecommerce = false
```

## Process Routing

| Scope | has_ecommerce | Load |
|-------|--------------|------|
| LOCAL | false | `kit/process-local.md` |
| LOCAL | true | `kit/process-local.md` + `kit/process-ecommerce-addon.md` |
| NATIONAL | false | `kit/process-national.md` |
| NATIONAL | true | `kit/process-national.md` + `kit/process-ecommerce-addon.md` |
| ECOMMERCE | — | `kit/process-ecommerce.md` |

## Keyword Format Cheat Sheet

| Scope | Page Type | Format | Example |
|-------|-----------|--------|---------|
| Local PLB | Location | `[business type] in [city]` | "med spa in Summit NJ" |
| Local PLB | Service-Location | `[service] [city]` | "botox Summit NJ" |
| Local SAB | Service-Area | `[service] [county] ([base])` | "plumber Somerset County (Franklin Township)" |
| National | Solution | `[solution name]` | "project management software" |
| National | Industry | `[solution] for [industry]` | "CRM for healthcare" |
| National | Resource | `[topical keyword]` | "how to improve team productivity" |
| E-commerce | Product | `[product name]` / `buy [product]` | "buy ergonomic office chair" |
| E-commerce | Category | `[category name]` / `shop [category]` | "shop office chairs" |
| E-commerce | Buying Guide | `best [category] for [use case]` | "best office chairs for back pain" |
| E-commerce | Comparison | `[A] vs [B]` | "Herman Miller vs Steelcase" |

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

1. **Local SAB targeting city instead of county** — SABs target PARENT GEO (county)
2. **Local PLB: Services before Locations in nav** — Locations come first
3. **National: no content hub** — National sites need pillar-spoke architecture
4. **E-commerce: flat product listing** — Products need category hierarchy
5. **Addon: shop displacing primary nav** — Shop is additive, not primary
6. **All scopes: duplicate URLs** — Run uniqueness check before finalizing

## When To Load Full Libraries

| Library | Load When |
|---------|-----------|
| `geo-hierarchy-guide.md` | Local SAB — county targeting rules |
| `location-page-guide.md` | Local PLB — location page structure |
| `content-hub-guide.md` | National — pillar-spoke design |
| `national-keyword-guide.md` | National — topical authority keywords |
| `industry-page-guide.md` | National B2B — industry verticals |
| `ecommerce-ia-guide.md` | E-commerce — catalog taxonomy |
| `product-page-guide.md` | E-commerce — product page structure |
