---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: spine-ecommerce
business_name: Spine Outfitters
business_type: D2C
business_scope: ECOMMERCE
status: complete
---

# SEO Meta Mapping: Spine Outfitters

## Overview

Title tags and meta descriptions for every page in the IA. Implement these values directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Outfitters
**IA Source:** `/.spec/workspaces/schema-spine/deliverables/architecture/spine-ecommerce-ia/ia.md`

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>`.

| Route | Title Chars | Description Chars | Plan Violations |
|-------|-------------|-------------------|-----------------|
| / | 56 | 157 | none |
| /products/trail-pack/ | 56 | 155 | none |
| /collections/packs/ | 55 | 156 | none |
| /cart/ | 55 | 155 | none |

`plan_violations`: `[]`

---

## Implementation Notes

- Titles go in the `<title>` tag within `<head>`.
- Meta descriptions: `<meta name="description" content="...">`.
- `/cart/` also carries `<meta name="robots" content="noindex">`.
- For Astro: set in page frontmatter or SEO component props.

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Spine Outfitters - Outdoor Gear, Packs & Field Equipment | Outdoor gear from Spine Outfitters. Shop trail packs and field gear built for long days outside, sold direct from the brand. Browse the catalog and shop now. |
| /products/trail-pack/ | Trail Pack 32L - Outdoor Packs & Gear - Spine Outfitters | The Trail Pack 32L is a 32-liter trail pack from Spine Outfitters, made to carry your field gear on long days outside. Buy direct from the brand. Shop now. |
| /collections/packs/ | Packs Collection for Trail and Field - Spine Outfitters | Discover the Spine Outfitters packs collection. Browse trail packs and carry gear for every outing, all sold direct from the brand. Shop the collection now. |
| /cart/ | Your Cart - Review Your Outdoor Gear - Spine Outfitters | Review the outdoor gear in your Spine Outfitters cart, update quantities, and continue to checkout. Every item in your order is sold direct from the brand. |

---

## Page-by-Page Mapping

### Home

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | outdoor gear | - |
| **Title Tag** | Spine Outfitters - Outdoor Gear, Packs & Field Equipment | 56 chars |
| **Meta Description** | Outdoor gear from Spine Outfitters. Shop trail packs and field gear built for long days outside, sold direct from the brand. Browse the catalog and shop now. | 157 chars |

---

### Trail Pack

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /products/trail-pack/ | - |
| **Template** | PRODUCT | - |
| **Target Keyword** | trail pack | - |
| **Title Tag** | Trail Pack 32L - Outdoor Packs & Gear - Spine Outfitters | 56 chars |
| **Meta Description** | The Trail Pack 32L is a 32-liter trail pack from Spine Outfitters, made to carry your field gear on long days outside. Buy direct from the brand. Shop now. | 155 chars |

---

### Packs

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /collections/packs/ | - |
| **Template** | COLLECTION | - |
| **Target Keyword** | packs collection | - |
| **Title Tag** | Packs Collection for Trail and Field - Spine Outfitters | 55 chars |
| **Meta Description** | Discover the Spine Outfitters packs collection. Browse trail packs and carry gear for every outing, all sold direct from the brand. Shop the collection now. | 156 chars |

---

### Cart

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cart/ | noindex |
| **Template** | FUNCTIONAL | - |
| **Target Keyword** | none | - |
| **Title Tag** | Your Cart - Review Your Outdoor Gear - Spine Outfitters | 55 chars |
| **Meta Description** | Review the outdoor gear in your Spine Outfitters cart, update quantities, and continue to checkout. Every item in your order is sold direct from the brand. | 155 chars |

---

## Title Tag Guidelines Applied

1. **Length:** 50-60 characters.
2. **Keyword:** Product or category keyword near the start. HOME leads with the store name per the ecommerce format.
3. **Brand:** Spine Outfitters in every title.
4. **Uniqueness:** Each page has a distinct title.

| Template | Format |
|----------|--------|
| HOME | `[Store Name] - [Value Prop]` |
| PRODUCT | `[Product Name] - [Category] - [Store]` |
| COLLECTION | `[Collection Name] - [Store]` |
| FUNCTIONAL | `[Page Title] - [Store]` |

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters.
2. **CTA:** Transactional verbs ("Shop now", "Browse", "Shop the collection").
3. **Trust signal:** "sold direct from the brand", which the IA supports (D2C). No shipping, returns, or price claims, because the IA states none.
4. **Uniqueness:** Each page has a distinct description.
5. **Geo:** No geographic modifiers. The store has no physical locations in the IA.

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-extract-batch (`meta_mapping_path`)
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Add free-shipping or returns trust signals only after the business confirms those policies.
