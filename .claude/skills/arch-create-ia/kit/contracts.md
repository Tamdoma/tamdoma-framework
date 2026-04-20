---
version: "1.0.0"
skill: arch-create-ia
purpose: Shared contracts for all scopes (local, national, ecommerce)
---

# IA Contracts

## Template Type Registry

### Local Scope

| Type | Emoji | Description |
|------|-------|-------------|
| HOME | 🏠 | Root page ("/") |
| CUSTOM | 📂 | Hub/landing pages (5-7 max; exception: may exceed if `category_hub_pages = true`) |
| LOCATION | 📍 | Physical location pages (PLB) |
| SERVICE-AREA | 📍 | County/region geo-targeted pages (SAB) |
| SERVICE | 🔧 | Individual service pages |
| SERVICE-LOCATION | 🔧 | Service + city combo (PLB, 3-level URL) |
| SERVICE-AREA-COMBO | 🔧 | Service + county combo (SAB, 3-level URL) |
| SECONDARY | 📄 | Utility pages (privacy, terms, about, contact) |

### National Scope

| Type | Emoji | Description |
|------|-------|-------------|
| HOME | 🏠 | Root page ("/") |
| CUSTOM | 📂 | Hub/landing pages |
| SOLUTION | 💡 | Solution/product offering pages |
| INDUSTRY | 🏭 | Industry vertical pages |
| RESOURCE | 📚 | Blog posts, guides, whitepapers |
| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, careers) |

### E-commerce Scope

| Type | Emoji | Description |
|------|-------|-------------|
| HOME | 🏠 | Root page ("/") |
| CUSTOM | 📂 | Hub/landing pages |
| PRODUCT | 🛒 | Individual product pages |
| CATEGORY | 📦 | Product category/department pages |
| COLLECTION | 🏷️ | Curated collection/brand pages |
| BUYING-GUIDE | 📖 | "Best X for Y" / "How to choose" pages |
| COMPARISON | ⚖️ | Side-by-side product comparison pages |
| FUNCTIONAL | ⚙️ | Commerce functional pages (cart, checkout, account, wishlist, order tracking) |
| SECONDARY | 📄 | Utility pages (about, contact, privacy, terms, returns, shipping) |

## Unified Emoji Legend

| Emoji | Type(s) | Scope |
|-------|---------|-------|
| 🏠 | HOME | All |
| 📂 | CUSTOM | All |
| 📍 | LOCATION, SERVICE-AREA | Local |
| 🔧 | SERVICE, SERVICE-LOCATION, SERVICE-AREA-COMBO | Local |
| 💡 | SOLUTION | National |
| 🏭 | INDUSTRY | National |
| 📚 | RESOURCE | National |
| 🛒 | PRODUCT | E-commerce |
| 📦 | CATEGORY | E-commerce |
| 🏷️ | COLLECTION | E-commerce |
| 📖 | BUYING-GUIDE | E-commerce |
| ⚖️ | COMPARISON | E-commerce |
| ⚙️ | FUNCTIONAL | E-commerce |
| 📄 | SECONDARY | All |

## URL Depth Rules

| Scope | Standard Pages | Exception Pages | Max Depth |
|-------|---------------|-----------------|-----------|
| Local | 2 levels | SERVICE-LOCATION, SERVICE-AREA-COMBO: 3 levels | 3 |
| National | 3 levels | Deep resource hierarchies: 4 levels | 4 |
| E-commerce | 3 levels | Deep catalog (dept → cat → subcat → product): 4-5 levels | 5 |

## Navigation Ordering Rules

### Local — PLB
1. Home → 2. **Locations** (TOP PRIORITY) → 3. Services → 4. About → 5. Contact

### Local — SAB
1. Home → 2. **Service Areas** (TOP PRIORITY) → 3. Services → 4. About → 5. Contact

### National — B2B
1. Home → 2. **Solutions/Products** → 3. Industries → 4. Resources → 5. Pricing → 6. About → 7. Contact/Demo

### National — B2C
1. Home → 2. **Products/Features** → 3. Pricing → 4. Resources/Blog → 5. About → 6. Contact/Sign Up

### E-commerce
1. Home → 2. **Shop/Categories** → 3. Collections/Brands → 4. Deals/Sale → 5. Blog/Guides → 6. About → 7. Cart/Account

## Slug Format

- Lowercase, hyphens between words
- No underscores, no trailing numbers unless meaningful
- No stop words unless necessary
- Match URL to page title intent
- Examples: `/services/laser-hair-removal/` ✓, `/services/Laser_Hair_Removal/` ✗

## Navigation Output Contract

The navigation deliverable must clearly indicate whether items are pages or groupings.

**Non-clickable headers** (grouping only, no URL):
```
Services (dropdown):
  GENERAL PEST CONTROL (header - no link)
    - Ant Control → /services/ant-control/
```

- Do NOT have URLs
- Do NOT appear in page counts
- Do NOT appear in the site tree diagram
- Breadcrumbs skip non-clickable levels

**Clickable links** (actual pages with URLs):
```
Services (dropdown):
  General Pest Control → /services/general-pest-control/
    - Ant Control → /services/ant-control/
```

- ARE counted in page totals
- DO appear in site tree diagram

## Site Tree Format Specification

```
[emoji] Page Name | /url/ | TYPE | pageType | "target keyword"
```

### pageType Values

- `CUSTOM` — Bespoke composition; unique layout per page
- `SECONDARY` — Simple prose wrapper (legal, terms)
- Named template type — Matches the TYPE column for dynamic route pages (e.g., SERVICE, LOCATION, PRODUCT)

**Classification rules:**
| Condition | pageType |
|-----------|----------|
| Homepage | `CUSTOM` |
| About page | `CUSTOM` |
| Pricing page | `CUSTOM` |
| 404 page | `CUSTOM` |
| Dynamic route pages | Named template type (same as TYPE column) |
| Legal pages (privacy, terms) | `SECONDARY` |
| Contact page (local PLB/SAB — has location details, map, service CTAs) | `CUSTOM` |
| Contact page (national/ecommerce — generic form-only) | `SECONDARY` |
| When uncertain | `CUSTOM` |

### Tree Structure Rules

- Use `├──` for intermediate child nodes
- Use `└──` for last child node
- Use `│` for vertical continuation lines
- Indent child nodes with proper spacing to align with parent
- All pages at same depth level should align vertically
- Every page has exactly five columns: Name | URL | TYPE | pageType | Keyword
