# Subroutine: structure/url-design

## Purpose

Design URLs following the URL Rule in `kit/contracts.md` and SEO slug practice for all scopes.

## When to Use

Invoke on every full route after the mapping subroutines.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `pages` | array | Yes | All pages from mapping phase |
| `scope` | string | Yes | From the route: `default` local, `national-brand` national, `ecommerce` e-commerce |

## Process

Routes are written in the form the project's URL policy serves (the `fileUrl` form — slash-free for the kit default `never`+`file`, root `/`); for an existing project, read the policy from `<project_root>/.build-published.json`.

### URL Rule

Every new URL follows the URL Rule in `kit/contracts.md`.

### URL Format Guidelines

**Slugs:**
- Lowercase
- Hyphens between words
- No underscores
- No trailing numbers unless meaningful

**Examples:**
- `/laser-hair-removal` ✓
- `/Laser_Hair_Removal` ✗
- `/laser-hair-removal-1` ✗

### Hub Pages

Create hub pages for groupings:
- `/locations` — Lists all office landing pages (Local, more than one office city)
- `/services` — Lists all services (Local)
- `/solutions` — Lists all solutions (National)
- `/industries` — Lists all industry pages (National B2B)
- `/resources` or `/blog` — Content hub (National), only with at least one RESOURCE article row under it. The `## Footer Navigation` link to it exists only with the hub row.
- `/shop` — Product catalog root (E-commerce)
- `/collections` — Curated collections (E-commerce)
- `/guides` — Buying guides hub (E-commerce)

Hub pages are CUSTOM template type.

### E-commerce URL Patterns

| Pattern | Example | Scope |
|---------|---------|-------|
| `/shop/[slug]` | `/shop/laptops` | Taxonomy page (each level its own unique slug) |
| `/products/[slug]` | `/products/macbook-pro-16` | Product |
| `/collections/[slug]` | `/collections/summer-sale` | Collection page |
| `/brands/[slug]` | `/brands/apple` | Brand page |
| `/guides/[slug]` | `/guides/best-laptops-for-students` | Buying guide |
| `/compare/[slug]` | `/compare/macbook-vs-thinkpad` | Comparison page |

**Category Hub Pages (Only When `category_hub_pages = true` — Local scope):**
- Create additional pages at root `/[category-slug]` for each service category
- These are CUSTOM template type
- Services stay at root `/[service-slug]` (not nested under category URLs)

**Default Behavior (`category_hub_pages = false` — Local scope):**
- No category hub URLs exist
- Categories are visual groupings on the `/services` hub page and in navigation
- Categories are not pages and have no URLs

### URL Uniqueness

Each route appears once in the tree. Before writing, read the route column and give any repeated route its own slug.

### SEO Considerations

- Include target keyword in URL where natural
- Keep URLs short but descriptive
- Avoid stop words unless necessary
- Match URL to page title intent

## Output

Returns:
- Complete URL list
- Duplicate check results

## Validation

- [ ] Every new URL follows the URL Rule in `kit/contracts.md`; kept live URLs stay unchanged
- [ ] No duplicate URLs
- [ ] All slugs lowercase with hyphens
- [ ] Hub pages created for groupings
- [ ] URLs match page intent
