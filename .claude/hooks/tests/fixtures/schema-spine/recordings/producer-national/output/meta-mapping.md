---
created: 2026-10-08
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

This document provides optimized title tags and meta descriptions for all pages defined in the information architecture. These values should be implemented directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Cloud Systems
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-national-ia/ia.md
**Scope:** NATIONAL (no geographic modifiers)

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- For Astro: Set in page frontmatter or SEO component props
- Titles use ` - ` as the brand separator. The national format's ` | ` separator would split the markdown table cells that downstream parsers read.

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Inventory Software for Distributors - Spine Cloud Systems | Inventory software built for mid-market distributors. Spine Cloud Systems keeps all your stock data in one cloud platform your team can share. Request a demo. |
| /platform/ | Inventory Management Platform - Spine Cloud Systems | Discover the Spine Cloud Systems inventory management platform, a cloud system made for mid-market distributors. See how it fits your team and request a demo. |
| /about/ | About Spine Cloud Systems - Cloud Inventory for Distributors | Learn about Spine Cloud Systems, the team building cloud inventory software for mid-market distributors. Read our story and see what drives our work each day. |
| /contact/ | Contact Spine Cloud Systems - Talk to Our Inventory Team | Contact Spine Cloud Systems to talk about cloud inventory software for your distribution business. Ask a question, request a demo, or reach our support team. |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | inventory software | - |
| **Title Tag** | Inventory Software for Distributors - Spine Cloud Systems | 57 chars |
| **Meta Description** | Inventory software built for mid-market distributors. Spine Cloud Systems keeps all your stock data in one cloud platform your team can share. Request a demo. | 158 chars |

---

### Platform

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /platform/ | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | inventory management platform | - |
| **Title Tag** | Inventory Management Platform - Spine Cloud Systems | 51 chars |
| **Meta Description** | Discover the Spine Cloud Systems inventory management platform, a cloud system made for mid-market distributors. See how it fits your team and request a demo. | 158 chars |

---

### About

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /about/ | - |
| **Template** | SECONDARY (about) | - |
| **Target Keyword** | about spine cloud systems | - |
| **Title Tag** | About Spine Cloud Systems - Cloud Inventory for Distributors | 60 chars |
| **Meta Description** | Learn about Spine Cloud Systems, the team building cloud inventory software for mid-market distributors. Read our story and see what drives our work each day. | 158 chars |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY (contact) | - |
| **Target Keyword** | contact spine cloud systems | - |
| **Title Tag** | Contact Spine Cloud Systems - Talk to Our Inventory Team | 56 chars |
| **Meta Description** | Contact Spine Cloud Systems to talk about cloud inventory software for your distribution business. Ask a question, request a demo, or reach our support team. | 157 chars |

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md` (`plan` records and `plan_violations`).

| Route | Title chars | Description chars | Primary keyword |
|-------|-------------|-------------------|-----------------|
| / | 57 | 158 | inventory software |
| /platform/ | 51 | 158 | inventory management platform |
| /about/ | 60 | 158 | about spine cloud systems |
| /contact/ | 56 | 157 | contact spine cloud systems |

**plan_violations:** none (0)

---

## Title Tag Guidelines Applied

1. **Length:** 50-60 characters (hard max 60)
2. **Primary keyword:** Near the beginning
3. **Brand:** At the end after ` - `
4. **Uniqueness:** Each page has a distinct title
5. **No geographic modifiers**

**Format by Template (national):**

| Template | Format |
|----------|--------|
| HOME | `[Primary Value Prop] - [Brand]` |
| SOLUTION | `[Solution Name] - [Brand]` |
| SECONDARY (about) | `About [Brand] - [Tagline]` |
| SECONDARY (contact) | `Contact [Brand] - [Prompt]` |

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters (hard max 160)
2. **Call to action:** At the end
3. **Keywords:** Included naturally
4. **Uniqueness:** Each page has a distinct description
5. **No geographic modifiers**

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro (dev-extract-batch reads this file as `meta_mapping_path`)
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Copy states only what the IA states (cloud inventory platform for mid-market distributors). No product features were invented.
