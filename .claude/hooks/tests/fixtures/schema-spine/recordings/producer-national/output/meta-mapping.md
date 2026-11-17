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

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Cloud Systems
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/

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
| / | Inventory Software for Distributors \| Spine Cloud Systems | Cloud inventory management software for mid-market distributors. Track stock across every warehouse and connect your ERP and accounting tools. Book a demo. | Cloud Inventory Management for Mid-Market Distributors |
| /platform/ | Inventory Management Platform \| Spine Cloud Systems | Discover inventory management platform features for distributors. Track stock across all your warehouses in one cloud system. See the plans and book a demo. | Inventory Management Platform |
| /about/ | About Our Inventory Software Company \| Spine Cloud Systems | Meet Spine Cloud Systems, the team behind cloud inventory software for mid-market distributors. Read our story, meet our leaders and see who we build for. | About Spine Cloud Systems |
| /contact/ | Contact Sales for Inventory Software \| Spine Cloud Systems | Contact the Spine Cloud Systems sales team about inventory management software for your distribution business. Call, email or send a message to book a demo. | Contact Our Sales Team |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | Inventory Software for Distributors \| Spine Cloud Systems | 57 |
| **Meta Description** | Cloud inventory management software for mid-market distributors. Track stock across every warehouse and connect your ERP and accounting tools. Book a demo. | 155 |
| **H1** | Cloud Inventory Management for Mid-Market Distributors | - |

---

### Platform

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /platform/ | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | Inventory Management Platform \| Spine Cloud Systems | 51 |
| **Meta Description** | Discover inventory management platform features for distributors. Track stock across all your warehouses in one cloud system. See the plans and book a demo. | 156 |
| **H1** | Inventory Management Platform | - |

---

### About

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /about/ | - |
| **Template** | SECONDARY | about |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | About Our Inventory Software Company \| Spine Cloud Systems | 58 |
| **Meta Description** | Meet Spine Cloud Systems, the team behind cloud inventory software for mid-market distributors. Read our story, meet our leaders and see who we build for. | 154 |
| **H1** | About Spine Cloud Systems | - |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY | contact |
| **Target Keyword** | - | page_brief is null |
| **Title Tag** | Contact Sales for Inventory Software \| Spine Cloud Systems | 58 |
| **Meta Description** | Contact the Spine Cloud Systems sales team about inventory management software for your distribution business. Call, email or send a message to book a demo. | 156 |
| **H1** | Contact Our Sales Team | - |

---

## Title Tag Guidelines Applied

- **Brand:** At the end after ` | `
- **Uniqueness:** Each page has a distinct title
- **Geography:** No city, state or region modifiers (national scope)

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** Each ends with a demo or contact action
3. **Keywords:** Inventory software terms used naturally
4. **Uniqueness:** Each page has a distinct description
5. **Geography:** No city, state or region modifiers (national scope)

---

## Summary

Generated from `meta-plan-summary.js --mapping meta-mapping.md` (`plan` records and `plan_violations`).

| Route | Title Chars | Description Chars | H1 |
|-------|-------------|-------------------|----|
| / | 57 | 155 | Cloud Inventory Management for Mid-Market Distributors |
| /platform/ | 51 | 156 | Inventory Management Platform |
| /about/ | 58 | 154 | About Spine Cloud Systems |
| /contact/ | 58 | 156 | Contact Our Sales Team |

**plan_violations:** none

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** No route has a page brief read, so every Target Keyword is `-`.
