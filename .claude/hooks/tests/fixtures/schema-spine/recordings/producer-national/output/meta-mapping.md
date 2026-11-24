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

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Cloud Systems
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-national/

---

## Summary

Rows from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md` (`plan` records, `plan_violations: []`).

| Route | Title Chars | Description Chars | Plan Violations |
|-------|-------------|-------------------|-----------------|
| / | 40 | 160 | none |
| /platform/ | 51 | 159 | none |
| /about/ | 30 | 160 | none |
| /contact/ | 32 | 160 | none |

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
| / | Inventory Software - Spine Cloud Systems | Cloud inventory software for mid-market distributors. Track stock across warehouses in one platform that connects to your ERP and accounting tools. Book a demo. | Cloud Inventory Software for Mid-Market Distributors |
| /platform/ | Inventory Management Platform - Spine Cloud Systems | Discover inventory management platform features that track stock across every warehouse. See the onboarding steps and plan tiers for distributors. Book a demo. | The Inventory Management Platform That Tracks Stock Across Your Warehouses |
| /about/ | About Us - Spine Cloud Systems | Learn about Spine Cloud Systems, the company building cloud inventory software for mid-market distributors. Meet our leadership team and see who we serve today. | About Spine Cloud Systems |
| /contact/ | Contact Us - Spine Cloud Systems | Contact Spine Cloud Systems to talk with our sales team about cloud inventory software. Send a message, call or email us, and book a demo of the platform today. | Contact the Spine Cloud Systems Sales Team |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | inventory software | page-plan.yaml keyword |
| **Title Tag** | Inventory Software - Spine Cloud Systems | 40 |
| **Meta Description** | Cloud inventory software for mid-market distributors. Track stock across warehouses in one platform that connects to your ERP and accounting tools. Book a demo. | 160 |
| **H1** | Cloud Inventory Software for Mid-Market Distributors | - |

---

### Platform

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /platform/ | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | inventory management platform | page-plan.yaml keyword |
| **Title Tag** | Inventory Management Platform - Spine Cloud Systems | 51 |
| **Meta Description** | Discover inventory management platform features that track stock across every warehouse. See the onboarding steps and plan tiers for distributors. Book a demo. | 159 |
| **H1** | The Inventory Management Platform That Tracks Stock Across Your Warehouses | - |

---

### About

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /about/ | - |
| **Template** | SECONDARY | about |
| **Target Keyword** | about spine cloud systems | page-plan.yaml keyword |
| **Title Tag** | About Us - Spine Cloud Systems | 30 |
| **Meta Description** | Learn about Spine Cloud Systems, the company building cloud inventory software for mid-market distributors. Meet our leadership team and see who we serve today. | 160 |
| **H1** | About Spine Cloud Systems | - |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY | contact |
| **Target Keyword** | contact spine cloud systems | page-plan.yaml keyword |
| **Title Tag** | Contact Us - Spine Cloud Systems | 32 |
| **Meta Description** | Contact Spine Cloud Systems to talk with our sales team about cloud inventory software. Send a message, call or email us, and book a demo of the platform today. | 160 |
| **H1** | Contact the Spine Cloud Systems Sales Team | - |

---

## Title Tag Guidelines Applied

Every title tag follows the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines". The home and platform pages are national commercial pages: IA keyword, then the brand. About and contact are non-commercial: page name, then the brand.

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Included where relevant
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourages click-through

No description carries a geographic modifier.

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** H1 qualifiers come from `business/info.md` (mid-market distributors, cloud) and the wireframe briefs (stock tracked across warehouses, sales contact form). No other business record exists.
