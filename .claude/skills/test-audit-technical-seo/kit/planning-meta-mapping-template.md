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

This document provides optimized title tags and meta descriptions for all pages defined in the information architecture. These values should be implemented directly during development.

**Pages Mapped:** [n]
**Business Name:** [Business Name]
**IA Source:** [path to architecture.md]

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- For Astro: Set in page frontmatter or SEO component props
- For SvelteKit: Set in `+page.ts` load function or SEO component

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | [title] | [description] |
| /locations/ | [title] | [description] |
| /services/ | [title] | [description] |
| /about/ | [title] | [description] |
| /contact/ | [title] | [description] |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | [from IA] | - |
| **Title Tag** | [title] | [character count] |
| **Meta Description** | [description] | [character count] |

---

### [Page Name]

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | [url] | - |
| **Template** | [type] | - |
| **Target Keyword** | [from IA] | - |
| **Title Tag** | [title] | [character count] |
| **Meta Description** | [description] | [character count] |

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
| LOCATION | `[Business Type] in [City] - [Business Name]` |
| SERVICE | `[Service Name] - [Location] - [Business Name]` |
| SERVICE-LOCATION | `[Service] in [City] - [Business Name]` |
| SERVICE-AREA | `[Service] [County] - [Business Name]` |
| SERVICE-AREA-COMBO | `[Service] [County] ([Base Location]) - [Business Name]` |
| CUSTOM | `[Hub Title] - [Business Name]` |
| SECONDARY | `[Page Title] - [Business Name]` |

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
