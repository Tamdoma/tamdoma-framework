---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: spine-national
business_name: Spine Cloud Systems
business_type: B2B
status: complete
---

# SEO Meta Mapping: spine-national

## Overview

Title tag, meta description and H1 for every route in the IA page plan. Implement these values directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Cloud Systems
**Page Plan:** `/.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml`
**Wireframes:** `/.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/`

---

## Summary

Built from `meta-plan-summary.js --mapping meta-mapping.md` output (`plan` records and `plan_violations`).

| Route | Title present | Description chars | H1 present | Plan violations |
|-------|---------------|-------------------|------------|-----------------|
| / | yes | 158 | yes | none |
| /platform/ | yes | 152 | yes | none |
| /about/ | yes | 152 | yes | none |
| /contact/ | yes | 157 | yes | none |

`plan_violations`: [] (no missing, over-cap or duplicate titles or descriptions).

---

## Implementation Notes

- All titles go in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- H1: the page's single `<h1>`, exactly as written here
- For Astro: set in page frontmatter or SEO component props

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Inventory Software - Spine Cloud Systems | Inventory software for mid-market distributors. Spine Cloud Systems tracks stock across warehouses and connects to your ERP and accounting tools. Book a demo. | Cloud Inventory Software Built for Mid-Market Distributors |
| /platform/ | Inventory Management Platform - Spine Cloud Systems | Discover inventory management platform features from Spine Cloud Systems. Track stock across all your warehouses in one cloud system. Book a demo today. | Track Stock Across Every Warehouse With One Inventory Management Platform |
| /about/ | About Us - Spine Cloud Systems | Learn about Spine Cloud Systems, the team building cloud inventory management software for mid-market distributors. Meet our leaders and read our story. | About Spine Cloud Systems |
| /contact/ | Contact Us - Spine Cloud Systems | Contact Spine Cloud Systems to talk with our sales team about cloud inventory management for your distribution business. Call, email, or send the form today. | Contact the Spine Cloud Systems Sales Team |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | inventory software | page-plan.yaml keyword |
| **Title Tag** | Inventory Software - Spine Cloud Systems | 40 |
| **Meta Description** | Inventory software for mid-market distributors. Spine Cloud Systems tracks stock across warehouses and connects to your ERP and accounting tools. Book a demo. | 158 |
| **H1** | Cloud Inventory Software Built for Mid-Market Distributors | - |

---

### Platform

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /platform/ | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | inventory management platform | page-plan.yaml keyword |
| **Title Tag** | Inventory Management Platform - Spine Cloud Systems | 51 |
| **Meta Description** | Discover inventory management platform features from Spine Cloud Systems. Track stock across all your warehouses in one cloud system. Book a demo today. | 152 |
| **H1** | Track Stock Across Every Warehouse With One Inventory Management Platform | - |

---

### About

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /about/ | - |
| **Template** | SECONDARY | - |
| **Target Keyword** | about spine cloud systems | page-plan.yaml keyword |
| **Title Tag** | About Us - Spine Cloud Systems | 30 |
| **Meta Description** | Learn about Spine Cloud Systems, the team building cloud inventory management software for mid-market distributors. Meet our leaders and read our story. | 152 |
| **H1** | About Spine Cloud Systems | - |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY | - |
| **Target Keyword** | contact spine cloud systems | page-plan.yaml keyword |
| **Title Tag** | Contact Us - Spine Cloud Systems | 32 |
| **Meta Description** | Contact Spine Cloud Systems to talk with our sales team about cloud inventory management for your distribution business. Call, email, or send the form today. | 157 |
| **H1** | Contact the Spine Cloud Systems Sales Team | - |

---

## Title Tag Guidelines Applied

Every title tag follows the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines": segments joined by ` - `, national commercial pages as `[keyword] - [brand]` with no place, non-commercial pages as `[page name] - [brand]`.

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** every description ends with one
3. **Keywords:** included naturally
4. **Uniqueness:** each page has a distinct description
5. **No geographic modifiers:** national scope

---

## Handoff Notes

- **Deliverable:** meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** see `schema-recommendations.md`
- **Notes:** CTAs use "book a demo" from the `demo-cta` sections. No claim goes beyond `business/info.md` and the wireframe briefs.
