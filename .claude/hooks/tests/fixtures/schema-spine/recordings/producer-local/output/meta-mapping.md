---
created: 2026-10-08
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: spine-local
business_name: Spine Plumbing Co
business_type: SAB
status: complete
---

# SEO Meta Mapping: spine-local

## Overview

This document provides optimized title tags and meta descriptions for all pages defined in the information architecture. These values should be implemented directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Plumbing Co
**IA Source:** /.spec/workspaces/schema-spine/deliverables/architecture/spine-local-ia/ia.md

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- For Astro: Set in page frontmatter or SEO component props
- For SvelteKit: Set in `+page.ts` load function or SEO component
- `/thank-you/` is a noindex form-confirmation page per the IA. It still receives a unique title and description, and must ship `<meta name="robots" content="noindex">`.

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Plumber in Harrison and Nearby Areas - Spine Plumbing Co | Spine Plumbing Co is your local plumber in Harrison and the surrounding county, from clogged drains to everyday plumbing needs. Contact us to book a visit. |
| /services/drain-cleaning/ | Drain Cleaning Services - Harrison - Spine Plumbing Co | Drain cleaning in Harrison that clears clogged sinks, tubs, and floor drains and restores flow. Serving the surrounding county. Contact Spine Plumbing Co today. |
| /contact/ | Contact Your Plumber in Harrison - Spine Plumbing Co | Contact Spine Plumbing Co, your plumber in Harrison and the surrounding county. Send a drain cleaning or plumbing request and our team will reply soon. |
| /thank-you/ | Thank You for Your Plumbing Request - Spine Plumbing Co | Thank you for contacting Spine Plumbing Co. We received your request, and our Harrison plumbing team will follow up soon to confirm details and set a visit. |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | plumber harrison | - |
| **Title Tag** | Plumber in Harrison and Nearby Areas - Spine Plumbing Co | 56 chars |
| **Meta Description** | Spine Plumbing Co is your local plumber in Harrison and the surrounding county, from clogged drains to everyday plumbing needs. Contact us to book a visit. | 155 chars |

---

### Drain Cleaning

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /services/drain-cleaning/ | - |
| **Template** | SERVICE | - |
| **Target Keyword** | drain cleaning harrison | - |
| **Title Tag** | Drain Cleaning Services - Harrison - Spine Plumbing Co | 54 chars |
| **Meta Description** | Drain cleaning in Harrison that clears clogged sinks, tubs, and floor drains and restores flow. Serving the surrounding county. Contact Spine Plumbing Co today. | 160 chars |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | CONTACT (SECONDARY format) | - |
| **Target Keyword** | plumber contact harrison | - |
| **Title Tag** | Contact Your Plumber in Harrison - Spine Plumbing Co | 52 chars |
| **Meta Description** | Contact Spine Plumbing Co, your plumber in Harrison and the surrounding county. Send a drain cleaning or plumbing request and our team will reply soon. | 151 chars |

---

### Thank You

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /thank-you/ | - |
| **Template** | SECONDARY | noindex |
| **Target Keyword** | none | IA lists no keyword |
| **Title Tag** | Thank You for Your Plumbing Request - Spine Plumbing Co | 55 chars |
| **Meta Description** | Thank you for contacting Spine Plumbing Co. We received your request, and our Harrison plumbing team will follow up soon to confirm details and set a visit. | 156 chars |

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>`.

| Route | Title Length | Description Length | Primary Keyword |
|-------|--------------|--------------------|-----------------|
| / | 56 | 155 | plumber harrison |
| /services/drain-cleaning/ | 54 | 160 | drain cleaning harrison |
| /contact/ | 52 | 151 | plumber contact harrison |
| /thank-you/ | 55 | 156 | none |

**plan_violations:** none (`[]`)

---

## Title Tag Guidelines Applied

All titles follow these principles:

1. **Length:** 50-60 characters (optimal for SERP display)
2. **Primary keyword:** Near the beginning
3. **Brand:** Included at end with separator (` - ` or ` | `)
4. **Uniqueness:** Each page has distinct title

**Format by Template:**

| Template | Format |
|----------|--------|
| HOME | `[Primary Keyword] - [Business Name]` |
| SERVICE | `[Service Name] - [Location] - [Business Name]` |
| CONTACT, SECONDARY | `[Page Title] - [Business Name]` |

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

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** The IA supplies no phone number, street address, or hours, so no description cites them. `/thank-you/` must ship a noindex robots meta.
