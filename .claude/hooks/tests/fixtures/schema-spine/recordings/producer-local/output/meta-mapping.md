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

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <this file>` (`plan` records and `plan_violations`).

| Route | Title Length | Description Length | Primary Keyword |
|-------|--------------|--------------------|-----------------|
| / | 56 | 153 | plumber harrison |
| /services/drain-cleaning/ | 54 | 159 | drain cleaning harrison |
| /contact/ | 52 | 158 | plumber contact harrison |
| /thank-you/ | 57 | 156 | none |

| Check | Result |
|-------|--------|
| Plan records | 4 |
| plan_violations | 0 (empty array) |

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- For Astro: Set in page frontmatter or SEO component props
- For SvelteKit: Set in `+page.ts` load function or SEO component
- `/thank-you/` is a noindex form-confirmation page per the IA. Render `<meta name="robots" content="noindex">` there. Its title and description still ship so the tab label and any shared link stay accurate.

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Plumber in Harrison and Nearby Areas - Spine Plumbing Co | Spine Plumbing Co is your local plumber in Harrison, serving homes across the surrounding county. Get drain cleaning and plumbing help. Contact us today. |
| /services/drain-cleaning/ | Drain Cleaning Services - Harrison - Spine Plumbing Co | Professional drain cleaning in Harrison from Spine Plumbing Co. We clear clogged sinks, tubs, and main lines across the county. Contact us to schedule service. |
| /contact/ | Contact Us - Plumber in Harrison - Spine Plumbing Co | Contact Spine Plumbing Co, your plumber in Harrison. Send a service request through our form and our team will follow up to schedule your plumbing visit soon. |
| /thank-you/ | Thank You - Your Request Was Received - Spine Plumbing Co | Thanks for contacting Spine Plumbing Co in Harrison. Your plumbing service request was received, and our team will follow up with you soon about next steps. |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | plumber harrison | - |
| **Title Tag** | Plumber in Harrison and Nearby Areas - Spine Plumbing Co | 56 chars |
| **Meta Description** | Spine Plumbing Co is your local plumber in Harrison, serving homes across the surrounding county. Get drain cleaning and plumbing help. Contact us today. | 153 chars |

---

### Drain Cleaning

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /services/drain-cleaning/ | - |
| **Template** | SERVICE | - |
| **Target Keyword** | drain cleaning harrison | - |
| **Title Tag** | Drain Cleaning Services - Harrison - Spine Plumbing Co | 54 chars |
| **Meta Description** | Professional drain cleaning in Harrison from Spine Plumbing Co. We clear clogged sinks, tubs, and main lines across the county. Contact us to schedule service. | 159 chars |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY (Contact) | IA template CONTACT |
| **Target Keyword** | plumber contact harrison | - |
| **Title Tag** | Contact Us - Plumber in Harrison - Spine Plumbing Co | 52 chars |
| **Meta Description** | Contact Spine Plumbing Co, your plumber in Harrison. Send a service request through our form and our team will follow up to schedule your plumbing visit soon. | 158 chars |

---

### Thank You

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /thank-you/ | noindex |
| **Template** | SECONDARY | - |
| **Target Keyword** | none | IA lists no target keyword |
| **Title Tag** | Thank You - Your Request Was Received - Spine Plumbing Co | 57 chars |
| **Meta Description** | Thanks for contacting Spine Plumbing Co in Harrison. Your plumbing service request was received, and our team will follow up with you soon about next steps. | 156 chars |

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
| SECONDARY | `[Page Title] - [Business Name]` |

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Included where relevant
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourages click-through

No phone number, hours, years in business, or license claims appear in any value. The IA does not supply them.

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** `/thank-you/` must carry `noindex`. If a phone number or service hours become available, they can strengthen the HOME and Contact descriptions.
