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
- `/cart/` is a FUNCTIONAL page: emit `<meta name="robots" content="noindex">`

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Outdoor Gear - Spine Outfitters | Outdoor gear for hikers, sold direct by Spine Outfitters. Shop trail packs and field gear from our Bend, Oregon store, shipped across the US. Shop now. | Outdoor Gear for Hikers, Sold Direct |
| /products/trail-pack/ | Trail Pack 32L - Spine Outfitters | The Trail Pack 32L is a 32-liter pack for hikers, sold direct by Spine Outfitters. Check its capacity, weight and materials, then add it to your cart. Shop now. | Trail Pack 32L |
| /collections/packs/ | Packs Collection - Spine Outfitters | Discover the packs collection from Spine Outfitters. Hiking packs, including the Trail Pack 32L, sold direct and shipped across the US. Shop the collection. | The Packs Collection |
| /cart/ | Cart - Spine Outfitters | Review the packs and field gear in your Spine Outfitters cart, check quantities and prices, then go to checkout. Orders ship direct from Bend, Oregon. | Your Cart |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | outdoor gear | page-plan.yaml keyword |
| **Title Tag** | Outdoor Gear - Spine Outfitters | 31 |
| **Meta Description** | Outdoor gear for hikers, sold direct by Spine Outfitters. Shop trail packs and field gear from our Bend, Oregon store, shipped across the US. Shop now. | 151 |
| **H1** | Outdoor Gear for Hikers, Sold Direct | - |

---

### Trail Pack

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /products/trail-pack/ | - |
| **Template** | PRODUCT | - |
| **Target Keyword** | trail pack | page-plan.yaml keyword |
| **Title Tag** | Trail Pack 32L - Spine Outfitters | 33 |
| **Meta Description** | The Trail Pack 32L is a 32-liter pack for hikers, sold direct by Spine Outfitters. Check its capacity, weight and materials, then add it to your cart. Shop now. | 160 |
| **H1** | Trail Pack 32L | - |

---

### Packs

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /collections/packs/ | - |
| **Template** | COLLECTION | - |
| **Target Keyword** | packs collection | page-plan.yaml keyword |
| **Title Tag** | Packs Collection - Spine Outfitters | 35 |
| **Meta Description** | Discover the packs collection from Spine Outfitters. Hiking packs, including the Trail Pack 32L, sold direct and shipped across the US. Shop the collection. | 156 |
| **H1** | The Packs Collection | - |

---

### Cart

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cart/ | - |
| **Template** | FUNCTIONAL | - |
| **Target Keyword** | - | page-plan.yaml keyword |
| **Title Tag** | Cart - Spine Outfitters | 23 |
| **Meta Description** | Review the packs and field gear in your Spine Outfitters cart, check quantities and prices, then go to checkout. Orders ship direct from Bend, Oregon. | 150 |
| **H1** | Your Cart | - |

---

## Summary

Generated from `meta-plan-summary.js --mapping meta-mapping.md`.

| Check | Result |
|-------|--------|
| Pages mapped | 4 (/, /products/trail-pack/, /collections/packs/, /cart/) |
| Titles present | 4 of 4 |
| Descriptions present | 4 of 4 |
| H1s present | 4 of 4 |
| Description lengths | 151, 160, 156, 150 (cap 160) |
| plan_violations | none |

---

## Title Tag Guidelines Applied

Every title tag follows the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines".

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Included where relevant
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourages click-through

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Trust signals use only business-record facts (direct sale, Bend, Oregon store, US shipping). The value-props section promises shipping, returns and warranty terms, but no business record states them, so no descriptions quote specific terms. Add them once a record carries them.
