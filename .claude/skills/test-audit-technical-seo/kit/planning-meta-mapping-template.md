---
created: [YYYY-MM-DD]
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: [Project Name]
business_name: [Business Name]
business_type: [PLB|SAB|B2B|B2C|D2C|marketplace]
status: complete
---

# SEO Meta Mapping: [Project Name]

## Overview

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** [n]
**Business Name:** [Business Name]
**Page Plan:** [path to page-plan.yaml]
**Wireframes:** [path to wireframes dir]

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
| / | [title] | [description] | [h1] |
| /locations | [title] | [description] | [h1] |
| /services | [title] | [description] | [h1] |
| /about | [title] | [description] | [h1] |
| /contact | [title] | [description] | [h1] |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | [page brief evidence.read.query, or -] | - |
| **Title Tag** | [title] | [character count] |
| **Meta Description** | [description] | [character count] |
| **H1** | [h1] | - |

---

### [Page Name]

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | [url] | - |
| **Template** | [type] | - |
| **Target Keyword** | [page brief evidence.read.query, or -] | - |
| **Title Tag** | [title] | [character count] |
| **Meta Description** | [description] | [character count] |
| **H1** | [h1] | - |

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

- **Deliverable:** Meta mapping for [n] pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** [Any special considerations]
