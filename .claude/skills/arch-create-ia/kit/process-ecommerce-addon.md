---
version: "1.0.0"
scope: ecommerce-addon
skill: arch-create-ia
purpose: E-commerce addon for hybrid local/national businesses
---

# E-commerce Addon Process

## When to Use

Load this process when a LOCAL or NATIONAL scope business also has `has_ecommerce: true`. This addon integrates a product catalog section into an existing IA without replacing the primary scope process.

Examples:
- Local bakery with online ordering → LOCAL + this addon
- National SaaS with a product store → NATIONAL + this addon
- Local restaurant with meal kit delivery → LOCAL + this addon
- Media company with merchandise → NATIONAL + this addon

## Integration Strategy

The addon adds a **Shop section** to the existing IA. It does NOT replace the primary scope structure — it extends it.

### What Gets Added

1. **Shop Hub Page** — `/shop` (CUSTOM type)
2. **Product Pages** — `/products/[slug]` (🛒 PRODUCT)
3. **Category Pages** — `/shop/[category]` (📦 CATEGORY, only if 10+ products)
4. **Minimal Checkout Flow** — `/cart`, `/checkout` (⚙️ FUNCTIONAL)
5. **Policy Pages** — `/shipping`, `/returns` (📄 SECONDARY, if not already present)

Shop URLs follow the URL Rule in `kit/contracts.md`.

### What Does NOT Change

- Primary navigation structure stays as-is (local: locations-first; national: solutions-first)
- Existing page types remain unchanged
- Shop appears as an **additional nav item**, not the primary one

## Addon Steps

### ADDON-1. Assess Catalog Size

| Catalog Size | Recommended Structure |
|-------------|----------------------|
| 1-10 products | Single `/shop` page listing all products (no separate product pages) |
| 11-30 products | `/shop` hub + flat `/products/[slug]` pages |
| 31-100 products | `/shop` hub + `/shop/[category]` + `/products/[slug]` |
| 100+ products | Consider upgrading to full ECOMMERCE scope instead of addon |

### ADDON-2. Add Shop to Navigation

Insert Shop into the existing navigation at an appropriate position:

**For LOCAL businesses:**
1. Home → 2. Locations/Service Areas → 3. Services → 4. **Shop** → 5. About → 6. Contact

**For NATIONAL businesses:**
1. Home → 2. Solutions/Products → 3. Industries → 4. Resources → 5. **Shop** → 6. Pricing → 7. About → 8. Contact

### ADDON-3. Map Products

For each product:
- Title, slug, category assignment
- Cross-links to relevant service/solution pages where applicable

### ADDON-4. Add Minimal Checkout Flow

Required pages:
- `/cart` (⚙️ FUNCTIONAL)
- `/checkout` (⚙️ FUNCTIONAL)

Optional (only if catalog > 30 products):
- `/account` (⚙️ FUNCTIONAL)
- `/account/orders` (⚙️ FUNCTIONAL)

### ADDON-5. Add Policy Pages

If not already present in the primary IA:
- `/shipping` (📄 SECONDARY)
- `/returns` (📄 SECONDARY)

### ADDON-6. Update Site Tree

Add the Shop branch to the existing site tree diagram. Use e-commerce emojis for the new pages.

## Validation Checklist — E-commerce Addon

- [ ] Shop section is integrated into existing IA (not replacing it)
- [ ] Shop nav position does not displace primary scope's priority items
- [ ] Product pages link back to relevant service/solution pages
- [ ] Cart and checkout pages exist
- [ ] Shipping/returns policies present
- [ ] Product count justifies chosen catalog structure
- [ ] If 100+ products, flagged for potential full ECOMMERCE scope upgrade
