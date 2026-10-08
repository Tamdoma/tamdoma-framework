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
**Planning Scope:** ECOMMERCE (D2C)

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- For Astro: Set in page frontmatter or SEO component props
- For SvelteKit: Set in `+page.ts` load function or SEO component
- `/cart/` is a FUNCTIONAL page: also emit `<meta name="robots" content="noindex">`
- Titles use the ` - ` separator so the values stay intact inside markdown tables

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Spine Outfitters - Outdoor Gear, Packs and Field Gear | Shop outdoor gear sold direct by Spine Outfitters. Browse trail packs and field gear built for long days outside, and order straight from the brand. Shop now. |
| /products/trail-pack/ | Trail Pack 32L - Packs and Field Gear - Spine Outfitters | The Trail Pack 32L is a 32-liter trail pack from Spine Outfitters. See photos, price, and capacity details, then order direct from the brand. Shop now. |
| /collections/packs/ | Packs Collection - Outdoor Packs - Spine Outfitters | Browse the Spine Outfitters packs collection. Compare trail packs side by side, including the Trail Pack 32L, and buy direct from the brand. Browse packs. |
| /cart/ | Your Cart - Review Items and Check Out - Spine Outfitters | Review the items in your Spine Outfitters cart. Change quantities or remove products, then continue to checkout to place your order direct with the brand. |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | outdoor gear | - |
| **Title Tag** | Spine Outfitters - Outdoor Gear, Packs and Field Gear | 53 chars |
| **Meta Description** | Shop outdoor gear sold direct by Spine Outfitters. Browse trail packs and field gear built for long days outside, and order straight from the brand. Shop now. | 158 chars |

---

### Trail Pack

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /products/trail-pack/ | - |
| **Template** | PRODUCT | - |
| **Target Keyword** | trail pack | - |
| **Title Tag** | Trail Pack 32L - Packs and Field Gear - Spine Outfitters | 56 chars |
| **Meta Description** | The Trail Pack 32L is a 32-liter trail pack from Spine Outfitters. See photos, price, and capacity details, then order direct from the brand. Shop now. | 151 chars |

---

### Packs

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /collections/packs/ | - |
| **Template** | COLLECTION | - |
| **Target Keyword** | packs collection | - |
| **Title Tag** | Packs Collection - Outdoor Packs - Spine Outfitters | 51 chars |
| **Meta Description** | Browse the Spine Outfitters packs collection. Compare trail packs side by side, including the Trail Pack 32L, and buy direct from the brand. Browse packs. | 154 chars |

---

### Cart

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /cart/ | - |
| **Template** | FUNCTIONAL | noindex |
| **Target Keyword** | none | - |
| **Title Tag** | Your Cart - Review Items and Check Out - Spine Outfitters | 57 chars |
| **Meta Description** | Review the items in your Spine Outfitters cart. Change quantities or remove products, then continue to checkout to place your order direct with the brand. | 154 chars |

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>` (`plan` records and `plan_violations`).

| Route | Title Chars | Description Chars | Plan Violations |
|-------|-------------|-------------------|-----------------|
| / | 53 | 158 | none |
| /products/trail-pack/ | 56 | 151 | none |
| /collections/packs/ | 51 | 154 | none |
| /cart/ | 57 | 154 | none |

`plan_violations`: `[]` (4 plan records)

---

## Title Tag Guidelines Applied

All titles follow these principles:

1. **Length:** 50-60 characters (optimal for SERP display)
2. **Primary keyword:** Near the beginning (HOME leads with the store name per the HOME format)
3. **Brand:** Included at end with ` - ` separator
4. **Uniqueness:** Each page has distinct title
5. **No geographic modifiers:** The store has no physical locations in the IA

**Format by Template:**

| Template | Format |
|----------|--------|
| HOME | `[Store Name] - [Value Prop]` |
| PRODUCT | `[Product Name] - [Category] - [Store]` |
| COLLECTION | `[Collection Name] - [Descriptor] - [Store]` |
| FUNCTIONAL | `[Page Title] - [Store]` |

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Transactional CTA on HOME, PRODUCT, and COLLECTION
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Trust signal:** Direct purchase from the brand. The IA supplies no shipping, returns, or guarantee terms, so none are claimed

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Add shipping or returns trust signals to PRODUCT and COLLECTION descriptions once the business confirms those terms. Keep each description within 160 characters.
