---
created: 2026-11-28
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: Row Fixture Co
business_name: Row Fixture Co
business_type: SAB
status: complete
---

# SEO Meta Mapping: Row Fixture Co

## Overview

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 2
**Business Name:** Row Fixture Co
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/row-fixture/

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
| / | Fixture Plumbing - Maple Grove, MN - Call Today | Fixture plumbing for Maple Grove homes, from leaky taps to full repipes. Call Row Fixture Co at 555-011-2200 to book a same-week visit with a licensed plumber. | Maple Grove Plumber for Fixture Repairs |
| /contact/ | Contact Row Fixture Co - Maple Grove Plumbers | Contact Row Fixture Co in Maple Grove for fixture plumbing help. Call 555-011-2200 weekdays 8am-5pm, or send the form and we call back within one business day. | Contact Row Fixture Co |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | plumber maple grove | page-plan.yaml keyword |
| **Title Tag** | Fixture Plumbing - Maple Grove, MN - Call Today | 47 chars |
| **Meta Description** | Fixture plumbing for Maple Grove homes, from leaky taps to full repipes. Call Row Fixture Co at 555-011-2200 to book a same-week visit with a licensed plumber. | 159 |
| **H1** | Maple Grove Plumber for Fixture Repairs | - |

---

### Contact

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /contact/ | - |
| **Template** | SECONDARY | - |
| **Target Keyword** | contact plumber maple grove | page-plan.yaml keyword |
| **Title Tag** | Contact Row Fixture Co - Maple Grove Plumbers | 45 |
| **Meta Description** | Contact Row Fixture Co in Maple Grove for fixture plumbing help. Call 555-011-2200 weekdays 8am-5pm, or send the form and we call back within one business day. | 159 |
| **H1** | Contact Row Fixture Co | - |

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

## Handoff Notes

- **Deliverable:** Meta mapping for 2 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Fixture file for the meta row edit script: same shape as the planning template output, with no Summary section.
