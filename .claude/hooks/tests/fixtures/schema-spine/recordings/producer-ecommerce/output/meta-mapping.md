---
created: 2026-10-08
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

This document provides optimized title tags and meta descriptions for all pages defined in the information architecture. These values should be implemented directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Outfitters
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-ecommerce-ia/ia.md

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- For Astro: Set in page frontmatter or SEO component props
- For SvelteKit: Set in `+page.ts` load function or SEO component
- `/cart/` is a functional noindex page per the IA. It still receives a unique title and description, and must ship `<meta name="robots" content="noindex">`.

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Spine Outfitters - Outdoor Gear, Packs and Field Gear | Spine Outfitters sells outdoor gear direct to you, from trail packs to field gear built for the trail. Browse the packs collection and shop outdoor gear now. |
| /products/trail-pack/ | Trail Pack 32L - Packs and Field Gear - Spine Outfitters | The Trail Pack 32L is a 32-liter trail pack from Spine Outfitters, sold direct with no middleman. See the specs, pick your pack, and add it to your cart today. |
| /collections/packs/ | Packs Collection - Shop Outdoor Packs - Spine Outfitters | Shop the Spine Outfitters packs collection. See trail and outdoor packs sold direct from the brand and find the right pack for your next trip. Browse now. |
| /cart/ | Your Cart - Review Items and Checkout - Spine Outfitters | Review the items in your Spine Outfitters cart, change quantities or remove gear, and move to checkout when your outdoor gear and packs order is ready to go. |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | outdoor gear | - |
| **Title Tag** | Spine Outfitters - Outdoor Gear, Packs and Field Gear | 53 chars |
| **Meta Description** | Spine Outfitters sells outdoor gear direct to you, from trail packs to field gear built for the trail. Browse the packs collection and shop outdoor gear now. | 157 chars |

---

### Trail Pack

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /products/trail-pack/ | - |
| **Template** | PRODUCT | - |
| **Target Keyword** | trail pack | - |
| **Title Tag** | Trail Pack 32L - Packs and Field Gear - Spine Outfitters | 56 chars |
| **Meta Description** | The Trail Pack 32L is a 32-liter trail pack from Spine Outfitters, sold direct with no middleman. See the specs, pick your pack, and add it to your cart today. | 159 chars |

---

### Packs

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /collections/packs/ | - |
| **Template** | COLLECTION | - |
| **Target Keyword** | packs collection | - |
| **Title Tag** | Packs Collection - Shop Outdoor Packs - Spine Outfitters | 56 chars |
| **Meta Description** | Shop the Spine Outfitters packs collection. See trail and outdoor packs sold direct from the brand and find the right pack for your next trip. Browse now. | 154 chars |

---

### Cart

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cart/ | - |
| **Template** | FUNCTIONAL | noindex |
| **Target Keyword** | none | IA lists no keyword |
| **Title Tag** | Your Cart - Review Items and Checkout - Spine Outfitters | 56 chars |
| **Meta Description** | Review the items in your Spine Outfitters cart, change quantities or remove gear, and move to checkout when your outdoor gear and packs order is ready to go. | 157 chars |

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>`.

| Route | Title Length | Description Length | Primary Keyword |
|-------|--------------|--------------------|-----------------|
| / | 53 | 157 | outdoor gear |
| /products/trail-pack/ | 56 | 159 | trail pack |
| /collections/packs/ | 56 | 154 | packs collection |
| /cart/ | 56 | 157 | none |

**plan_violations:** none (`[]`)

---

## Title Tag Guidelines Applied

All titles follow these principles:

1. **Length:** 50-60 characters (optimal for SERP display)
2. **Primary keyword:** Near the beginning
3. **Brand:** Included in every title with the ` - ` separator
4. **Uniqueness:** Each page has distinct title

**Format by Template:**

| Template | Format |
|----------|--------|
| HOME | `[Store Name] - [Value Prop]` |
| PRODUCT | `[Product Name] - [Category] - [Store]` |
| COLLECTION | `[Collection Name] - [Descriptor] - [Store]` |
| FUNCTIONAL | `[Page Title] - [Store]` |

The subroutine allows ` | ` or ` - ` as the brand separator. This mapping uses ` - ` because a literal pipe inside a markdown table cell splits the cell for the meta-mapping reader.

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Transactional verbs (shop, browse, add to cart, checkout)
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourages click-through

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** The IA supplies no shipping, returns, or guarantee terms, so no description cites a trust signal beyond direct sale. Add one once the store confirms its policy. `/cart/` must ship a noindex robots meta.
