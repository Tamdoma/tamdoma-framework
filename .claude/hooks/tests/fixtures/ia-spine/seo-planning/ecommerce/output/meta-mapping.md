---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: Fernhollow Tea Co.
business_name: Fernhollow Tea Co.
business_type: D2C
status: complete
---

# SEO Meta Mapping: Fernhollow Tea Co.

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
- For SvelteKit: Set in `+page.ts` load function or SEO component

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| /shop/sencha | Shop Loose Leaf Sencha Green Tea \| Fernhollow Tea Co. | Loose leaf sencha green tea to brew hot or iced. Sencha 100 g, $14.00, ships across the US in 3-5 business days. 30-day returns on unopened tea. Shop now. | Loose Leaf Sencha Green Tea |

---

## Page-by-Page Mapping

### Sencha

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /shop/sencha | - |
| **Template** | CATEGORY | - |
| **Target Keyword** | sencha green tea | page brief evidence.read.query |
| **Title Tag** | Shop Loose Leaf Sencha Green Tea \| Fernhollow Tea Co. | 53 |
| **Meta Description** | Loose leaf sencha green tea to brew hot or iced. Sencha 100 g, $14.00, ships across the US in 3-5 business days. 30-day returns on unopened tea. Shop now. | 154 |
| **H1** | Loose Leaf Sencha Green Tea | - |

Sources: "loose leaf" from `business/info.md`; Sencha 100 g at 14.00 USD from `products/sample-products/sencha-100g.md`; US shipping in 3-5 business days from `policies/shipping.md`; 30-day returns from `facts/trust.yaml#guarantees`; "brew hot or iced" from the wireframe `brewing-guide` section.

---

## Summary

| Route | Title chars | Description chars | H1 | Plan violations |
|-------|-------------|-------------------|----|-----------------|
| /shop/sencha | 53 | 154 | Loose Leaf Sencha Green Tea | none |

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` | `)
- **Uniqueness:** Each page has distinct title
- **Geography:** None. The store is online-only with no physical locations on record.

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

- **Deliverable:** Meta mapping for 1 page
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** The CATEGORY template carries the recorded FDA disclosure (`facts/trust.yaml#disclosures`) in its `health-benefits` section. No title or description makes a health claim.
