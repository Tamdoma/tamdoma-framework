---
created: 2026-11-17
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

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Outfitters
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-ecommerce/

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- H1: the page's single `<h1>`, exactly as written here
- For Astro: Set in page frontmatter or SEO component props
- For SvelteKit: Set in `+page.ts` load function or SEO component
- `/cart/` is a FUNCTIONAL page: add `<meta name="robots" content="noindex">`

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Hiking Packs & Field Gear Sold Direct \| Spine Outfitters | Packs and field gear for hikers, sold direct through the Spine Outfitters online store. Browse trail packs and field gear for long days out. Shop now. | Packs and Field Gear for Hikers |
| /products/trail-pack/ | Trail Pack 32L Backpack for Hiking \| Spine Outfitters | The Trail Pack 32L hiking backpack gives you 32 liters of space for a full trail day. See the specs, photos and customer reviews, then buy direct. Shop now. | Trail Pack 32L |
| /collections/packs/ | Hiking Packs & Backpacks Collection \| Spine Outfitters | Discover the Spine Outfitters hiking packs collection. Every pack shown with price and photos so you can find the right fit for your trail. Shop the collection. | Hiking Packs |
| /cart/ | Your Cart: Review Items and Checkout \| Spine Outfitters | Review the packs and field gear in your cart, check quantities and prices, then go to checkout. Every order is sold direct to you by Spine Outfitters. | Your Cart |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | - | - |
| **Title Tag** | Hiking Packs & Field Gear Sold Direct \| Spine Outfitters | 56 |
| **Meta Description** | Packs and field gear for hikers, sold direct through the Spine Outfitters online store. Browse trail packs and field gear for long days out. Shop now. | 150 |
| **H1** | Packs and Field Gear for Hikers | - |

---

### Trail Pack 32L

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /products/trail-pack/ | - |
| **Template** | PRODUCT | - |
| **Target Keyword** | - | - |
| **Title Tag** | Trail Pack 32L Backpack for Hiking \| Spine Outfitters | 53 |
| **Meta Description** | The Trail Pack 32L hiking backpack gives you 32 liters of space for a full trail day. See the specs, photos and customer reviews, then buy direct. Shop now. | 156 |
| **H1** | Trail Pack 32L | - |

---

### Packs Collection

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /collections/packs/ | - |
| **Template** | COLLECTION | - |
| **Target Keyword** | - | - |
| **Title Tag** | Hiking Packs & Backpacks Collection \| Spine Outfitters | 54 |
| **Meta Description** | Discover the Spine Outfitters hiking packs collection. Every pack shown with price and photos so you can find the right fit for your trail. Shop the collection. | 160 |
| **H1** | Hiking Packs | - |

---

### Cart

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cart/ | - |
| **Template** | FUNCTIONAL | noindex |
| **Target Keyword** | - | - |
| **Title Tag** | Your Cart: Review Items and Checkout \| Spine Outfitters | 55 |
| **Meta Description** | Review the packs and field gear in your cart, check quantities and prices, then go to checkout. Every order is sold direct to you by Spine Outfitters. | 151 |
| **H1** | Your Cart | - |

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities, not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` | `)
- **Uniqueness:** Each page has distinct title
- **Geo:** No geographic modifiers. The store sells online across the United States.

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** Transactional CTA on every indexable page
3. **Keywords:** No route has a page brief read, so no Target Keyword is set. Descriptions name the page subject plainly.
4. **Uniqueness:** Each page has distinct description
5. **Trust signals:** Only "sold direct" is used. Business records hold no shipping, returns or warranty terms, so none are claimed.

---

## Summary

Generated from `meta-plan-summary.js --mapping meta-mapping.md` (`plan_violations: []`).

| Route | Title | Meta Description | H1 | Primary Keyword |
|-------|-------|------------------|----|-----------------|
| / | present | present | present | - |
| /products/trail-pack/ | present | present | present | - |
| /collections/packs/ | present | present | present | - |
| /cart/ | present | present | present | - |

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** The home value-props section asks for shipping, returns and warranty terms. Add them to the business records before copy or meta descriptions can cite them.
