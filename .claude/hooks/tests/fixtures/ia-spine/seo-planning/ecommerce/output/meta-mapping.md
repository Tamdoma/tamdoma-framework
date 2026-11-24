---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: ecommerce
business_name: Fernhollow Tea Co.
business_type: D2C
status: complete
---

# SEO Meta Mapping: ecommerce

## Overview

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 1
**Business Name:** Fernhollow Tea Co.
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- H1: the page's single `<h1>`, exactly as written here
- For Astro: Set in page frontmatter or SEO component props

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| /shop/sencha | Shop Loose Leaf Sencha Green Tea \| Fernhollow Tea Co. | Loose leaf sencha green tea, the steamed green tea Japan drinks every day. Shop Sencha 100 g for $14.00, with 30-day returns on unopened tea. Shop now. | Loose Leaf Sencha Green Tea |

---

## Page-by-Page Mapping

### Sencha

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /shop/sencha | - |
| **Template** | CATEGORY | - |
| **Target Keyword** | sencha green tea | page_brief.evidence.read.query |
| **Title Tag** | Shop Loose Leaf Sencha Green Tea \| Fernhollow Tea Co. | 53 |
| **Meta Description** | Loose leaf sencha green tea, the steamed green tea Japan drinks every day. Shop Sencha 100 g for $14.00, with 30-day returns on unopened tea. Shop now. | 151 |
| **H1** | Loose Leaf Sencha Green Tea | - |

Sources: "loose leaf" from `business/info.md`. "Sencha 100 g" and "$14.00" from `products/sample-products/sencha-100g.md`. "30-day returns on unopened tea" from `facts/trust.yaml#guarantees`. "Steamed" and "everyday Japanese green tea" are the general sencha facts the wireframe's `hero` and `processing-method` sections cover.

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>`.

| Route | Title Chars | Description Chars | H1 |
|-------|-------------|-------------------|----|
| /shop/sencha | 53 | 151 | Loose Leaf Sencha Green Tea |

**plan_violations:** none

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities, not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` | `)
- **Uniqueness:** Each page has distinct title
- **Geo:** No geographic modifier. The store has no physical location.

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** "Shop now"
3. **Keywords:** Target keyword "sencha green tea" included once
4. **Trust signal:** 30-day returns on unopened tea (`facts/trust.yaml`)
5. **Uniqueness:** Each page has distinct description

---

## Handoff Notes

- **Deliverable:** Meta mapping for 1 page
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** The price in the description comes from the catalog record. Update the description if the Sencha 100 g price changes.
