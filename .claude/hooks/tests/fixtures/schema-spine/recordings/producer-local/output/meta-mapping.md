---
created: 2026-11-25
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: schema-spine
business_name: Spine Plumbing Co
business_type: SAB
status: complete
---

# SEO Meta Mapping: schema-spine

## Overview

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 4
**Business Name:** Spine Plumbing Co
**Page Plan:** /.spec/workspaces/schema-spine/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/schema-spine/deliverables/architecture/wireframes/spine-local/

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
| / | Plumber - Harrison, OH - Call Us Today! | Spine Plumbing Co is the plumber for Harrison homes and shops. Scheduled drain cleaning, pipe repair and fixture service. Call +1-555-013-4477 to book today. | Plumber for Harrison Homes and Shops |
| /services/drain-cleaning/ | Drain Cleaning - Harrison, OH - Call Us Today! | Clear clogged drains with scheduled drain cleaning from Spine Plumbing Co, for Harrison homes and shops. Call +1-555-013-4477 to book a visit in Harrison, OH. | Scheduled Drain Cleaning in Harrison |
| /contact/ | Contact Your Harrison Plumber - Spine Plumbing Co | Contact Spine Plumbing Co, your Harrison plumber. Call +1-555-013-4477 or email dispatch@spine.example.com, Mon-Fri 8-6 and Sat 9-2, or request a visit online. | Contact Spine Plumbing Co, Your Harrison Plumber |
| /thank-you/ | Request Received - Spine Plumbing Co | Your visit request reached Spine Plumbing Co. Our Harrison office replies in business hours, Mon-Fri 8-6 and Sat 9-2. Need us sooner? Call +1-555-013-4477. | Your Visit Request Was Sent |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | plumber harrison | page-plan.yaml keyword |
| **Title Tag** | Plumber - Harrison, OH - Call Us Today! | 39 |
| **Meta Description** | Spine Plumbing Co is the plumber for Harrison homes and shops. Scheduled drain cleaning, pipe repair and fixture service. Call +1-555-013-4477 to book today. | 157 |
| **H1** | Plumber for Harrison Homes and Shops | - |

---

### Drain Cleaning

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /services/drain-cleaning/ | - |
| **Template** | SERVICE | - |
| **Target Keyword** | drain cleaning harrison | page-plan.yaml keyword |
| **Title Tag** | Drain Cleaning - Harrison, OH - Call Us Today! | 46 |
| **Meta Description** | Clear clogged drains with scheduled drain cleaning from Spine Plumbing Co, for Harrison homes and shops. Call +1-555-013-4477 to book a visit in Harrison, OH. | 158 |
| **H1** | Scheduled Drain Cleaning in Harrison | - |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY | - |
| **Target Keyword** | plumber contact harrison | page-plan.yaml keyword |
| **Title Tag** | Contact Your Harrison Plumber - Spine Plumbing Co | 49 |
| **Meta Description** | Contact Spine Plumbing Co, your Harrison plumber. Call +1-555-013-4477 or email dispatch@spine.example.com, Mon-Fri 8-6 and Sat 9-2, or request a visit online. | 159 |
| **H1** | Contact Spine Plumbing Co, Your Harrison Plumber | - |

---

### Thank You

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /thank-you/ | - |
| **Template** | SECONDARY | - |
| **Target Keyword** | - | page-plan.yaml keyword |
| **Title Tag** | Request Received - Spine Plumbing Co | 36 |
| **Meta Description** | Your visit request reached Spine Plumbing Co. Our Harrison office replies in business hours, Mon-Fri 8-6 and Sat 9-2. Need us sooner? Call +1-555-013-4477. | 155 |
| **H1** | Your Visit Request Was Sent | - |

---

## Title Tag Guidelines Applied

Every title tag follows the one title tag rule in `libraries/on-page-elements-guide.md` "Mapping Guidelines".

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Included where relevant
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourages click-through

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md` (`plan` records and `plan_violations`).

| Route | Title Length | Description Length | Plan Violations |
|-------|--------------|--------------------|-----------------|
| / | 39 | 157 | none |
| /services/drain-cleaning/ | 46 | 158 | none |
| /contact/ | 49 | 159 | none |
| /thank-you/ | 36 | 155 | none |

**plan_violations:** `[]`

---

## Handoff Notes

- **Deliverable:** Meta mapping for 4 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** The commercial ending `Call Us Today!` is the one site-wide call to action. `/thank-you/` is a form confirmation page, so its title and H1 state the outcome.
