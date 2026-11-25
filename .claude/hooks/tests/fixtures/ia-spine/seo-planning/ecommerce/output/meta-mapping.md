---
created: 2026-11-25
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
- For SvelteKit: Set in `+page.ts` load function or SEO component

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| /shop/sencha | Sencha Green Tea - Fernhollow Tea Co. | Sencha green tea in loose-leaf 100 g packs, plus how to brew it hot or iced. 30-day returns on unopened tea and US shipping in 3-5 business days. Shop now. | Loose-Leaf Sencha Green Tea |

---

## Page-by-Page Mapping

### Sencha

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /shop/sencha | - |
| **Template** | CATEGORY | - |
| **Target Keyword** | sencha green tea | page-plan.yaml keyword |
| **Title Tag** | Sencha Green Tea - Fernhollow Tea Co. | 37 |
| **Meta Description** | Sencha green tea in loose-leaf 100 g packs, plus how to brew it hot or iced. 30-day returns on unopened tea and US shipping in 3-5 business days. Shop now. | 155 |
| **H1** | Loose-Leaf Sencha Green Tea | - |

Sources: "loose-leaf" from `business/info.md`, "100 g" from `products/sample-products/sencha-100g.md`, "30-day returns on unopened tea" from `facts/trust.yaml#guarantees`, "US shipping in 3-5 business days" from `policies/shipping.md`, "brew it hot or iced" from the `brewing-guide` section of the route view.

---

## Summary

Built from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md`.

| Route | Title Chars | Description Chars | H1 | plan_violations |
|-------|-------------|-------------------|----|-----------------|
| /shop/sencha | 37 | 155 | Loose-Leaf Sencha Green Tea | none |

---

## Title Tag Guidelines Applied

Every title tag follows the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines". Category pages: category keyword, ending is the store.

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
- **Notes:** No price in the title or description, since price changes. No health claim in the meta description. The FDA disclosure in `facts/trust.yaml#disclosures` applies to this CATEGORY page and belongs in the page body with the `health-benefits` section.
