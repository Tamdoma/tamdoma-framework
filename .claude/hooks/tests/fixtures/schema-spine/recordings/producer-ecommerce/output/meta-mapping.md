---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: spine-ecommerce
business_name: Spine Outfitters
business_type: D2C
status: complete
---

# SEO Meta Mapping: spine-ecommerce

## Overview

Title tag, meta description and H1 for every route in the IA page plan. Implement these values directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Outfitters
**Page Plan:** `/.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml`
**Wireframes:** `/.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-ecommerce/`

---

## Implementation Notes

- All titles go in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- H1: the page's single `<h1>`, exactly as written here
- For Astro: set in page frontmatter or SEO component props
- `/cart/` also carries `<meta name="robots" content="noindex">`

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Outdoor Gear - Spine Outfitters | Outdoor gear built for hikers and sold direct by Spine Outfitters. Shop packs and field gear from our own online store with no middleman between us. Shop now. | Outdoor Gear for Hikers, Sold Direct |
| /products/trail-pack/ | Trail Pack 32L - Spine Outfitters | Trail Pack 32L from Spine Outfitters: a 32-liter trail pack made for hikers. See the specs, photos and reviews, then buy direct from our store. Shop now. | Trail Pack 32L |
| /collections/packs/ | Packs Collection - Spine Outfitters | Browse the Spine Outfitters packs collection, made for hikers who want the right pack. Compare every pack by name, price and photo, then buy direct. Shop packs. | Packs Collection for Hikers |
| /cart/ | Cart - Spine Outfitters | Review the items in your Spine Outfitters cart and check each quantity and price. Then go to checkout to finish your order direct with our online store today. | Your Cart |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | outdoor gear | page-plan.yaml keyword |
| **Title Tag** | Outdoor Gear - Spine Outfitters | 31 |
| **Meta Description** | Outdoor gear built for hikers and sold direct by Spine Outfitters. Shop packs and field gear from our own online store with no middleman between us. Shop now. | 158 |
| **H1** | Outdoor Gear for Hikers, Sold Direct | - |

---

### Trail Pack

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /products/trail-pack/ | - |
| **Template** | PRODUCT | - |
| **Target Keyword** | trail pack | page-plan.yaml keyword |
| **Title Tag** | Trail Pack 32L - Spine Outfitters | 33 |
| **Meta Description** | Trail Pack 32L from Spine Outfitters: a 32-liter trail pack made for hikers. See the specs, photos and reviews, then buy direct from our store. Shop now. | 153 |
| **H1** | Trail Pack 32L | - |

---

### Packs

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /collections/packs/ | - |
| **Template** | COLLECTION | - |
| **Target Keyword** | packs collection | page-plan.yaml keyword |
| **Title Tag** | Packs Collection - Spine Outfitters | 35 |
| **Meta Description** | Browse the Spine Outfitters packs collection, made for hikers who want the right pack. Compare every pack by name, price and photo, then buy direct. Shop packs. | 160 |
| **H1** | Packs Collection for Hikers | - |

---

### Cart

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cart/ | - |
| **Template** | FUNCTIONAL | - |
| **Target Keyword** | - | page-plan.yaml keyword |
| **Title Tag** | Cart - Spine Outfitters | 23 |
| **Meta Description** | Review the items in your Spine Outfitters cart and check each quantity and price. Then go to checkout to finish your order direct with our online store today. | 158 |
| **H1** | Your Cart | - |

---

## Summary

Rows built from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md` (`plan_violations: []`).

| Page | Template Type | Title Tag | Chars | Meta Description | Chars | H1 |
|------|--------------|-----------|-------|-----------------|-------|----|
| / | HOME | Outdoor Gear - Spine Outfitters | 31 | Outdoor gear built for hikers and sold direct by Spine Outfitters. Shop packs and field gear from our own online store with no middleman between us. Shop now. | 158 | Outdoor Gear for Hikers, Sold Direct |
| /products/trail-pack/ | PRODUCT | Trail Pack 32L - Spine Outfitters | 33 | Trail Pack 32L from Spine Outfitters: a 32-liter trail pack made for hikers. See the specs, photos and reviews, then buy direct from our store. Shop now. | 153 | Trail Pack 32L |
| /collections/packs/ | COLLECTION | Packs Collection - Spine Outfitters | 35 | Browse the Spine Outfitters packs collection, made for hikers who want the right pack. Compare every pack by name, price and photo, then buy direct. Shop packs. | 160 | Packs Collection for Hikers |
| /cart/ | FUNCTIONAL | Cart - Spine Outfitters | 23 | Review the items in your Spine Outfitters cart and check each quantity and price. Then go to checkout to finish your order direct with our online store today. | 158 | Your Cart |

---

## Title Tag Guidelines Applied

Every title tag follows the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines". The product title leads with the product name and has no price or category. The collection title uses the collection keyword. Home and cart use `[page name or keyword] - Spine Outfitters`.

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** Transactional CTA on every commercial page
3. **Keywords:** Each page's Target Keyword appears naturally
4. **Uniqueness:** Each page has a distinct description
5. **Trust signal:** "Sold direct" / "buy direct" from `business/info.md`. No shipping, returns or warranty terms are claimed because no business record states them.

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Home `value-props` asks for shipping, returns and warranty terms, but the business records hold none. Add those records before the copy states them.
