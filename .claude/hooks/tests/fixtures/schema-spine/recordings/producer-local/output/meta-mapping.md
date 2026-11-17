---
created: 2026-11-17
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
| / | Harrison, OH Plumber for Drains & Pipes - Spine Plumbing Co | Scheduled plumbing for Harrison homes and shops. Drain cleaning, pipe repair and fixture service. Call Spine Plumbing Co to book your visit in Harrison, OH. | Plumber for Harrison Homes and Shops |
| /services/drain-cleaning/ | Drain Cleaning in Harrison, OH - Spine Plumbing Co | Get slow and clogged drains flowing again. Spine Plumbing Co clears household and shop drains on a scheduled visit. Book drain cleaning in Harrison, OH now. | Drain Cleaning in Harrison, OH |
| /contact/ | Contact a Harrison, OH Plumber - Spine Plumbing Co | Contact Spine Plumbing Co in Harrison, OH. Call +1-555-013-4477, email dispatch@spine.example.com or use the form to request a scheduled plumbing visit. | Contact Spine Plumbing Co |
| /thank-you/ | Request Received - Spine Plumbing Co | Thanks for contacting Spine Plumbing Co. Your request for a plumbing visit in Harrison, OH was sent, and our office will reply to you during business hours. | Thanks, Your Request Was Sent |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Harrison, OH Plumber for Drains & Pipes - Spine Plumbing Co | 59 chars |
| **Meta Description** | Scheduled plumbing for Harrison homes and shops. Drain cleaning, pipe repair and fixture service. Call Spine Plumbing Co to book your visit in Harrison, OH. | 156 chars |
| **H1** | Plumber for Harrison Homes and Shops | - |

---

### Drain Cleaning

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /services/drain-cleaning/ | - |
| **Template** | SERVICE | - |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Drain Cleaning in Harrison, OH - Spine Plumbing Co | 50 chars |
| **Meta Description** | Get slow and clogged drains flowing again. Spine Plumbing Co clears household and shop drains on a scheduled visit. Book drain cleaning in Harrison, OH now. | 156 chars |
| **H1** | Drain Cleaning in Harrison, OH | - |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY | Contact |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Contact a Harrison, OH Plumber - Spine Plumbing Co | 50 chars |
| **Meta Description** | Contact Spine Plumbing Co in Harrison, OH. Call +1-555-013-4477, email dispatch@spine.example.com or use the form to request a scheduled plumbing visit. | 152 chars |
| **H1** | Contact Spine Plumbing Co | - |

---

### Thank You

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /thank-you/ | - |
| **Template** | SECONDARY | Form confirmation |
| **Target Keyword** | - | No page brief read |
| **Title Tag** | Request Received - Spine Plumbing Co | 36 chars |
| **Meta Description** | Thanks for contacting Spine Plumbing Co. Your request for a plumbing visit in Harrison, OH was sent, and our office will reply to you during business hours. | 156 chars |
| **H1** | Thanks, Your Request Was Sent | - |

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md` (`plan_violations: []`).

| Route | Title chars | Description chars | H1 set |
|-------|-------------|-------------------|--------|
| / | 59 | 156 | yes |
| /services/drain-cleaning/ | 50 | 156 | yes |
| /contact/ | 50 | 152 | yes |
| /thank-you/ | 36 | 156 | yes |

| Plan violations |
|-----------------|
| none |

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` - ` or ` | `)
- **Uniqueness:** Each page has distinct title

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
- **Notes:** No route has a page brief read, so every Target Keyword is `-`. Phone and email in the contact description come from `business/info.md`.
