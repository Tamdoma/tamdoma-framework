---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: national
business_name: Ledgerline Payroll
business_type: B2B
status: complete
---

# SEO Meta Mapping: Ledgerline Payroll (national)

## Overview

This document provides the title tag, meta description and H1 for every route in the IA page plan. These values should be implemented directly during development.

**Pages Mapped:** 2
**Business Name:** Ledgerline Payroll
**Page Plan:** /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
**Wireframes:** /.spec/workspaces/website/deliverables/architecture/wireframes/national/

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
| / | Payroll Services for Small Business \| Ledgerline Payroll | Payroll services and HR software for small business, from a registered IRS reporting agent that pays any tax penalty its own filing error causes. Book a demo. | Small Business Payroll Services and HR Software |
| /solutions/payroll-processing | Payroll Processing for Small Business \| Ledgerline Payroll | Discover payroll processing features for small business: weekly, biweekly or monthly pay runs with direct deposit and payroll tax filing. Request a demo. | Payroll Processing Services for Small Business |

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | payroll services for small business | page brief read `united-states--payroll-services-for-small-business` |
| **Title Tag** | Payroll Services for Small Business \| Ledgerline Payroll | 56 |
| **Meta Description** | Payroll services and HR software for small business, from a registered IRS reporting agent that pays any tax penalty its own filing error causes. Book a demo. | 158 |
| **H1** | Small Business Payroll Services and HR Software | - |

---

### Payroll Processing

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /solutions/payroll-processing | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | payroll services for small business | page brief read `united-states--payroll-services-for-small-business`; page plan keyword is `payroll processing services` |
| **Title Tag** | Payroll Processing for Small Business \| Ledgerline Payroll | 58 |
| **Meta Description** | Discover payroll processing features for small business: weekly, biweekly or monthly pay runs with direct deposit and payroll tax filing. Request a demo. | 153 |
| **H1** | Payroll Processing Services for Small Business | - |

---

## Summary

| Measure | Value |
|---------|-------|
| Plan records | 2 (`/`, `/solutions/payroll-processing`) |
| Title lengths | `/` 56, `/solutions/payroll-processing` 58 (cap 60) |
| Description lengths | `/` 158, `/solutions/payroll-processing` 153 (cap 160) |
| plan_violations | none |

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with separator (` | `)
- **Uniqueness:** Each page has distinct title
- **No geographic modifiers:** National scope. The New York, New Jersey and Pennsylvania service area stays out of titles, descriptions and H1s.

---

## Meta Description Guidelines Applied

All descriptions follow these principles:

1. **Length:** 150-160 characters (optimal for SERP display)
2. **Call to action:** Book or request a demo, the site's primary conversion (`demo-cta` section)
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has distinct description
5. **Facts only:** Every claim comes from a business record (`business/info.md`, `facts/trust.yaml`, `solutions/payroll-processing.md`, `solutions/payroll-tax-filing.md`)

---

## Handoff Notes

- **Deliverable:** Meta mapping for 2 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** Both routes share the target keyword `payroll services for small business` because both page briefs cite the same read. The solution page's title and H1 lead with payroll processing, the page plan keyword, so the two pages do not compete for the same head term.
