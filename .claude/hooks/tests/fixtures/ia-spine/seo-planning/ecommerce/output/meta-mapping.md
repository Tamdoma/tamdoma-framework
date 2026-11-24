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

## Summary

Built from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>` output.

| Route | Title Chars | Description Chars | H1 | Primary Keyword | Plan Violations |
|-------|-------------|-------------------|----|-----------------|-----------------|
| /shop/sencha | 53 | 160 | Loose-Leaf Sencha Green Tea | sencha green tea | none |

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
| /shop/sencha | Buy Sencha Green Tea, Loose Leaf \| Fernhollow Tea Co. | Loose-leaf sencha green tea with a hot and cold brew guide. Sencha 100 g for $14.00. US shipping in 3-5 business days, 30-day returns on unopened tea. Shop now. | Loose-Leaf Sencha Green Tea |

---

## Page-by-Page Mapping

### Sencha

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /shop/sencha | - |
| **Template** | CATEGORY | - |
| **Target Keyword** | sencha green tea | - |
| **Title Tag** | Buy Sencha Green Tea, Loose Leaf \| Fernhollow Tea Co. | 53 |
| **Meta Description** | Loose-leaf sencha green tea with a hot and cold brew guide. Sencha 100 g for $14.00. US shipping in 3-5 business days, 30-day returns on unopened tea. Shop now. | 160 |
| **H1** | Loose-Leaf Sencha Green Tea | - |

Sources: "loose-leaf" from `business/info.md`; "Sencha 100 g" and $14.00 from `products/sample-products/sencha-100g.md`; US shipping in 3-5 business days from `policies/shipping.md`; 30-day returns on unopened tea from `facts/trust.yaml#guarantees`; brew guide from the route's `brewing-guide` section.

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` - ` or ` | `)
- **Uniqueness:** Each page has distinct title
- **Geography:** No geographic modifier. The store has no physical location.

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
- **Notes:** The description quotes the $14.00 price of Sencha 100 g. Update it if the product record price changes. No free-shipping threshold, origin or organic claim appears because no business record states one.
