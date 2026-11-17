---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: Fernhollow Tea Co. website
business_name: Fernhollow Tea Co.
business_type: D2C
status: complete
---

# SEO Meta Mapping: Fernhollow Tea Co. website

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
| /shop/sencha | Sencha Green Tea: Japanese Loose Leaf \| Fernhollow Tea Co. | Sencha green tea, Japan's everyday steamed green tea, in loose leaf. Sencha 100 g for $14, US shipping in 3-5 days. 30-day returns on unopened tea. Shop now. | Sencha, Japan's Everyday Green Tea |

---

## Summary

Built from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>`.

| Route | Title Chars | Description Chars | H1 | Plan Violations |
|-------|-------------|-------------------|----|-----------------|
| /shop/sencha | 58 | 157 | Sencha, Japan's Everyday Green Tea | none |

---

## Page-by-Page Mapping

### Sencha

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /shop/sencha | page_role: offering |
| **Template** | CATEGORY | stem: category |
| **Target Keyword** | sencha green tea | page_brief evidence.read.query |
| **Title Tag** | Sencha Green Tea: Japanese Loose Leaf \| Fernhollow Tea Co. | 58 |
| **Meta Description** | Sencha green tea, Japan's everyday steamed green tea, in loose leaf. Sencha 100 g for $14, US shipping in 3-5 days. 30-day returns on unopened tea. Shop now. | 157 |
| **H1** | Sencha, Japan's Everyday Green Tea | follows the hero heading directive |

Sources: product and price from `products/sample-products/sencha-100g.md`, loose-leaf model from `business/info.md`, shipping from `policies/shipping.md`, returns from `facts/trust.yaml#guarantees`. Japanese origin and "everyday steamed green tea" come from the hero brief.

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities (sencha green tea, Japan, loose leaf), not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` | `)
- **Uniqueness:** Each page has distinct title
- **Geography:** No geographic modifier for the store. "Japanese" names the tea's origin, not a store location.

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
- **Notes:** No free-shipping claim is used because the business records hold none. Update the price in the description if `sencha-100g.md` changes or more sencha products are added.
