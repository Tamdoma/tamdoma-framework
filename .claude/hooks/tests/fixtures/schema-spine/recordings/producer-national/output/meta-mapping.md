---
created: 2026-11-17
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

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development. National scope: no geographic modifiers.

**Pages Mapped:** 4
**Business Name:** Spine Cloud Systems
**Page Plan:** `/.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml`
**Wireframes:** `/.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/`

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- H1: the page's single `<h1>`, exactly as written here
- Titles use a literal pipe separator (` | `). Table cells escape it as `\|`; implement the unescaped character.
- For Astro: Set in page frontmatter or SEO component props

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Inventory Software for Distributors \| Spine Cloud Systems | Cloud inventory management software built for mid-market distributors. Track stock across warehouses and connect your ERP and accounting tools. Book a demo. | Cloud Inventory Software for Mid-Market Distributors |
| /platform/ | Multi-Warehouse Inventory Management \| Spine Cloud Systems | Discover inventory management platform features. Track stock in every warehouse, compare plan tiers and see each onboarding step. Book a demo with our team. | Inventory Management Platform |
| /about/ | About Our Inventory Software Company \| Spine Cloud Systems | Meet the team behind Spine Cloud Systems. Learn how we build cloud inventory software for mid-market distributors and who leads the company. Get to know us. | About Spine Cloud Systems |
| /contact/ | Contact Sales or Book a Demo \| Spine Cloud Systems | Contact the Spine Cloud Systems sales team by phone, email or our form. Ask about cloud inventory software for distributors or book a platform demo today. | Contact Spine Cloud Systems |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | Inventory Software for Distributors \| Spine Cloud Systems | 57 |
| **Meta Description** | Cloud inventory management software built for mid-market distributors. Track stock across warehouses and connect your ERP and accounting tools. Book a demo. | 156 |
| **H1** | Cloud Inventory Software for Mid-Market Distributors | - |

---

### Platform

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /platform/ | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | Multi-Warehouse Inventory Management \| Spine Cloud Systems | 58 |
| **Meta Description** | Discover inventory management platform features. Track stock in every warehouse, compare plan tiers and see each onboarding step. Book a demo with our team. | 156 |
| **H1** | Inventory Management Platform | - |

---

### About

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /about/ | - |
| **Template** | SECONDARY | - |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | About Our Inventory Software Company \| Spine Cloud Systems | 58 |
| **Meta Description** | Meet the team behind Spine Cloud Systems. Learn how we build cloud inventory software for mid-market distributors and who leads the company. Get to know us. | 156 |
| **H1** | About Spine Cloud Systems | - |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY | - |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | Contact Sales or Book a Demo \| Spine Cloud Systems | 50 |
| **Meta Description** | Contact the Spine Cloud Systems sales team by phone, email or our form. Ask about cloud inventory software for distributors or book a platform demo today. | 154 |
| **H1** | Contact Spine Cloud Systems | - |

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md`.

| Route | Title Chars | Description Chars | H1 Present | Plan Violations |
|-------|-------------|-------------------|------------|-----------------|
| / | 57 | 156 | yes | none |
| /platform/ | 58 | 156 | yes | none |
| /about/ | 58 | 156 | yes | none |
| /contact/ | 50 | 154 | yes | none |

`plan_violations`: `[]` (4 plan records).

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities, not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with ` | ` separator
- **Uniqueness:** Each page has a distinct title
- **Geography:** No city, state or region modifiers

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** Closes every description
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has a distinct description
5. **Format:** HOME, SOLUTION and SECONDARY formats from `planning/national-meta-tag-generation`

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** No route has a page brief read, so every Target Keyword is `-`. Copy uses only facts from `business/info.md` and the wireframe section briefs.
