---
created: 2026-11-17
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: national
business_name: Ledgerline Payroll
business_type: B2B
status: complete
---

# SEO Meta Mapping: national

## Overview

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 2
**Business Name:** Ledgerline Payroll
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

---

## Summary

Generated from `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md`.

| Route | Title Chars | Description Chars | Primary Keyword | Plan Violations |
|-------|-------------|-------------------|-----------------|-----------------|
| / | 56 | 160 | payroll services for small business | none |
| /solutions/payroll-processing | 59 | 158 | payroll services for small business | none |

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
| / | Payroll Services for Small Business \| Ledgerline Payroll | Payroll services for small business that pay your team on time and file payroll taxes for you. We pay any penalty caused by our filing error. Start setup today. | Payroll Services for Small Businesses |
| /solutions/payroll-processing | Payroll Processing With Direct Deposit \| Ledgerline Payroll | Discover payroll processing features for small business: weekly, biweekly or monthly runs, direct deposit and payroll taxes filed for you. Book a walkthrough. | Payroll Processing for Small Businesses |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | payroll services for small business | - |
| **Title Tag** | Payroll Services for Small Business \| Ledgerline Payroll | 56 |
| **Meta Description** | Payroll services for small business that pay your team on time and file payroll taxes for you. We pay any penalty caused by our filing error. Start setup today. | 160 |
| **H1** | Payroll Services for Small Businesses | - |

---

### Payroll Processing

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /solutions/payroll-processing | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | payroll services for small business | - |
| **Title Tag** | Payroll Processing With Direct Deposit \| Ledgerline Payroll | 59 |
| **Meta Description** | Discover payroll processing features for small business: weekly, biweekly or monthly runs, direct deposit and payroll taxes filed for you. Book a walkthrough. | 158 |
| **H1** | Payroll Processing for Small Businesses | - |

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities, not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` | `)
- **Uniqueness:** Each page has distinct title
- **Geography:** No city, state or region modifiers (national scope)

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Included where relevant
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Compelling:** Encourages click-through

Claims trace to business records: the filing-error penalty promise is `facts/trust.yaml#guarantees`, weekly, biweekly and monthly runs with direct deposit is `solutions/payroll-processing.md`, and payroll tax filing is `solutions/payroll-tax-filing.md`.

---

## Handoff Notes

- **Deliverable:** Meta mapping for 2 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Both routes share the target keyword `payroll services for small business` because both page briefs cite the same read. The homepage title leads with that phrase and the solution title leads with Payroll Processing so the two pages stay distinct.
