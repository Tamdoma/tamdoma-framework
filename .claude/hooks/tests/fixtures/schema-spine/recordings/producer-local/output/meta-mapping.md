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
- `/thank-you/` is a noindex form-confirmation page per the IA. Emit `<meta name="robots" content="noindex">` there. Its title and description still ship for browser tabs and shares.

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Plumber in Harrison & Surrounding County - Spine Plumbing Co | Spine Plumbing Co is your local plumber in Harrison and the surrounding county. Drain cleaning and plumbing repairs done right. Contact us to book a visit. |
| /services/drain-cleaning/ | Drain Cleaning Services - Harrison - Spine Plumbing Co | Drain cleaning in Harrison from Spine Plumbing Co. We clear clogged sinks, showers, and main lines so water flows freely again. Contact us to schedule service. |
| /contact/ | Contact Your Plumber in Harrison - Spine Plumbing Co | Contact Spine Plumbing Co, your plumber in Harrison. Send a request for drain cleaning or plumbing help, and our team will reply soon to set up your visit. |
| /thank-you/ | Thank You, Your Request Was Received - Spine Plumbing Co | Thank you for contacting Spine Plumbing Co. We received your request and our Harrison plumbing team will reply soon to confirm the details of your visit. |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | plumber harrison | - |
| **Title Tag** | Plumber in Harrison & Surrounding County - Spine Plumbing Co | 60 characters |
| **Meta Description** | Spine Plumbing Co is your local plumber in Harrison and the surrounding county. Drain cleaning and plumbing repairs done right. Contact us to book a visit. | 155 characters |

---

### Drain Cleaning

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /services/drain-cleaning/ | - |
| **Template** | SERVICE | - |
| **Target Keyword** | drain cleaning harrison | - |
| **Title Tag** | Drain Cleaning Services - Harrison - Spine Plumbing Co | 54 characters |
| **Meta Description** | Drain cleaning in Harrison from Spine Plumbing Co. We clear clogged sinks, showers, and main lines so water flows freely again. Contact us to schedule service. | 159 characters |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | CONTACT (SECONDARY format) | - |
| **Target Keyword** | plumber contact harrison | - |
| **Title Tag** | Contact Your Plumber in Harrison - Spine Plumbing Co | 52 characters |
| **Meta Description** | Contact Spine Plumbing Co, your plumber in Harrison. Send a request for drain cleaning or plumbing help, and our team will reply soon to set up your visit. | 155 characters |

---

### Thank You

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /thank-you/ | noindex |
| **Template** | SECONDARY | - |
| **Target Keyword** | none | - |
| **Title Tag** | Thank You, Your Request Was Received - Spine Plumbing Co | 56 characters |
| **Meta Description** | Thank you for contacting Spine Plumbing Co. We received your request and our Harrison plumbing team will reply soon to confirm the details of your visit. | 153 characters |

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>` (`plan` records and `plan_violations`).

| Route | Title Length | Description Length | Primary Keyword |
|-------|--------------|--------------------|-----------------|
| / | 60 | 155 | plumber harrison |
| /services/drain-cleaning/ | 54 | 159 | drain cleaning harrison |
| /contact/ | 52 | 155 | plumber contact harrison |
| /thank-you/ | 56 | 153 | none |

| Plan Violations |
|-----------------|
| none (`plan_violations: []`) |

---

## Title Tag Guidelines Applied

All titles follow these principles:

1. **Length:** 50-60 characters (optimal for SERP display)
2. **Primary keyword:** Near the beginning
3. **Brand:** Included at end with separator (` - `)
4. **Uniqueness:** Each page has distinct title

**Format by Template:**

| Template | Format |
|----------|--------|
| HOME | `[Primary Keyword] - [Business Name]` |
| SERVICE | `[Service Name] - [Location] - [Business Name]` |
| SECONDARY (incl. CONTACT) | `[Page Title] - [Business Name]` |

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
- **Notes:** The IA gives no phone number, county name, or service claims (hours, licensing, emergency service). None were invented. Add them to titles or descriptions only once they are confirmed.
