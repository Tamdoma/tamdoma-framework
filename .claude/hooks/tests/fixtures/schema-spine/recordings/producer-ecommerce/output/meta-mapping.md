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
- `/cart/` is FUNCTIONAL: add `<meta name="robots" content="noindex">`
- For Astro: set in page frontmatter or SEO component props

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Hiking Packs & Field Gear \| Spine Outfitters | Spine Outfitters sells hiking packs and field gear direct to hikers. Browse packs and trail gear with shipping, returns and warranty terms up front. Shop now. | Packs and Field Gear for Hikers |
| /products/trail-pack/ | Trail Pack 32L Hiking Backpack \| Spine Outfitters | Carry your trail kit in the Trail Pack 32L hiking backpack. See its capacity, weight, materials and dimensions, then buy direct from Spine Outfitters. Shop now. | Trail Pack 32L |
| /collections/packs/ | Hiking Packs Collection \| Spine Outfitters | Discover hiking packs from Spine Outfitters. Compare every pack in one place by price and photos, and buy direct from the online store. Shop the collection. | Hiking Packs |
| /cart/ | Your Cart \| Spine Outfitters | Review the packs and field gear in your Spine Outfitters cart. Check each item, its quantity and price, then go to checkout to buy direct from the store. | Your Cart |

---

## Summary

Built from `meta-plan-summary.js --mapping meta-mapping.md` output (`plan_violations: []`).

| Route | Title Chars | Description Chars | H1 |
|-------|-------------|-------------------|----|
| / | 44 | 158 | Packs and Field Gear for Hikers |
| /products/trail-pack/ | 49 | 160 | Trail Pack 32L |
| /collections/packs/ | 42 | 156 | Hiking Packs |
| /cart/ | 28 | 153 | Your Cart |

**Plan violations:** none

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Hiking Packs & Field Gear \| Spine Outfitters | 44 |
| **Meta Description** | Spine Outfitters sells hiking packs and field gear direct to hikers. Browse packs and trail gear with shipping, returns and warranty terms up front. Shop now. | 158 |
| **H1** | Packs and Field Gear for Hikers | - |

---

### Trail Pack 32L

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /products/trail-pack/ | - |
| **Template** | PRODUCT | - |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Trail Pack 32L Hiking Backpack \| Spine Outfitters | 49 |
| **Meta Description** | Carry your trail kit in the Trail Pack 32L hiking backpack. See its capacity, weight, materials and dimensions, then buy direct from Spine Outfitters. Shop now. | 160 |
| **H1** | Trail Pack 32L | - |

---

### Packs Collection

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /collections/packs/ | - |
| **Template** | COLLECTION | - |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Hiking Packs Collection \| Spine Outfitters | 42 |
| **Meta Description** | Discover hiking packs from Spine Outfitters. Compare every pack in one place by price and photos, and buy direct from the online store. Shop the collection. | 156 |
| **H1** | Hiking Packs | - |

---

### Cart

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cart/ | - |
| **Template** | FUNCTIONAL | noindex |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Your Cart \| Spine Outfitters | 28 |
| **Meta Description** | Review the packs and field gear in your Spine Outfitters cart. Check each item, its quantity and price, then go to checkout to buy direct from the store. | 153 |
| **H1** | Your Cart | - |

---

## Title Tag Guidelines Applied

- **Brand:** at the end after ` | ` on every title
- **Uniqueness:** each page has a distinct title
- **Geography:** none (online store)

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** "Shop now", "Shop the collection", "go to checkout"
3. **Trust signal:** direct-from-store buying; HOME points to the shipping, returns and warranty terms the `value-props` section states
4. **Uniqueness:** each page has a distinct description
5. **No invented terms:** no shipping thresholds or return windows, since the business records give none

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** see `schema-recommendations.md`
- **Notes:** No page brief carries a Google read, so every Target Keyword is `-`. Once the store publishes concrete shipping and return terms, add them to the PRODUCT and COLLECTION descriptions.
