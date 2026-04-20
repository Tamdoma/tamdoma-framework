---
created: [YYYY-MM-DD]
skill: test-audit-technical-seo
version: 1.0.0
target: [URL or project path]
status: complete
related_audit: [path-to-audit-report.md]
---

# Title & Meta Description Mapping: [Domain/Project Name]

## Overview

This document provides a page-by-page mapping of current title tags and meta descriptions with recommendations for optimization.

**Pages Audited:** [n]
**Titles Needing Attention:** [n]
**Descriptions Needing Attention:** [n]

---

## Summary

| Issue | Count | Pages Affected |
|-------|-------|----------------|
| Missing title | [n] | [list page URLs] |
| Duplicate title | [n] | [list page URLs] |
| Title too long (>60 chars) | [n] | [list page URLs] |
| Title too short (<30 chars) | [n] | [list page URLs] |
| Missing meta description | [n] | [list page URLs] |
| Duplicate meta description | [n] | [list page URLs] |
| Description too long (>160 chars) | [n] | [list page URLs] |

---

## Page-by-Page Mapping

### Homepage

| Field | Current | Recommended | Notes |
|-------|---------|-------------|-------|
| **URL** | / | - | - |
| **Title** | [current title] | [recommended title] | [character count, issues] |
| **Meta Description** | [current description] | [recommended description] | [character count, issues] |
| **H1** | [current H1] | [recommended H1 if needed] | [issues] |

---

### [Page Name]

| Field | Current | Recommended | Notes |
|-------|---------|-------------|-------|
| **URL** | [url] | - | - |
| **Title** | [current title] | [recommended title] | [character count, issues] |
| **Meta Description** | [current description] | [recommended description] | [character count, issues] |
| **H1** | [current H1] | [recommended H1 if needed] | [issues] |

---

## Quick Reference Table

| Page URL | Current Title | Recommended Title | Current Meta | Recommended Meta |
|----------|---------------|-------------------|--------------|------------------|
| / | [title] | [recommended] | [description] | [recommended] |
| /about | [title] | [recommended] | [description] | [recommended] |
| /services | [title] | [recommended] | [description] | [recommended] |
| /contact | [title] | [recommended] | [description] | [recommended] |

---

## Title Tag Guidelines Used

Recommendations follow these principles:

1. **Length:** 50-60 characters (optimal for SERP display)
2. **Primary keyword:** Near the beginning
3. **Brand:** Included at end with separator (| or -)
4. **Uniqueness:** Each page has distinct title
5. **Accuracy:** Title matches page content

**Format Template:**
`[Primary Keyword] - [Secondary Descriptor] | [Brand Name]`

---

## Meta Description Guidelines Used

Recommendations follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Include when relevant
3. **Keywords:** Include naturally, don't stuff
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourage click-through

**Format Template:**
`[Value proposition]. [Key benefit or feature]. [Call to action].`

---

## Implementation Notes

- All titles should be implemented in the `<title>` tag within `<head>`
- Meta descriptions: `<meta name="description" content="...">`
- For Astro: Update SEO component props or frontmatter
- For SvelteKit: Update `+page.ts` or SEO component

---

## Handoff Notes

- **Completed:** Title and meta mapping for [n] pages
- **Implementation Skill:** dev-build-astro
- **Related Audit:** [path-to-audit-report.md]
