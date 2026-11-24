---
created: 2026-11-24
skill: test-audit-technical-seo
mode: planning
version: 2.0.0
project: Ledgerline Payroll national website
business_name: Ledgerline Payroll
business_type: B2B
status: complete
---

# SEO Meta Mapping: Ledgerline Payroll national website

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
- Table cells escape the title pipe as `\|`. The rendered title uses a plain ` | ` separator.

---

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
| / | Payroll Services for Small Business \| Ledgerline Payroll | Payroll services for small business: payroll and HR software for small employers. We pay any payroll tax penalty our own filing error causes. Contact us. | Payroll Services and HR Software for Small Business |
| /solutions/payroll-processing | Payroll Processing for Small Employers \| Ledgerline Payroll | Discover Ledgerline payroll processing: weekly, biweekly or monthly payroll with direct deposit, from a registered IRS reporting agent. Contact us today. | Weekly, Biweekly and Monthly Payroll Processing with Direct Deposit |

---

## Summary

Built from `meta-plan-summary.js --mapping meta-mapping.md` output (`plan` records and `plan_violations`).

| Route | Title chars (cap 60) | Description chars (cap 160) | H1 present |
|-------|----------------------|-----------------------------|------------|
| / | 56 | 153 | yes |
| /solutions/payroll-processing | 59 | 153 | yes |

**Plan violations:** none (`plan_violations: []`)

---

## Page-by-Page Mapping

### Homepage

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | / | - |
| **Template** | HOME | - |
| **Target Keyword** | payroll services for small business | - |
| **Title Tag** | Payroll Services for Small Business \| Ledgerline Payroll | 56 |
| **Meta Description** | Payroll services for small business: payroll and HR software for small employers. We pay any payroll tax penalty our own filing error causes. Contact us. | 153 |
| **H1** | Payroll Services and HR Software for Small Business | - |

Sources: "payroll and HR software for small employers" from `business/info.md`. The penalty promise from `facts/trust.yaml#guarantees`. The contact CTA matches the `cta-banner` section brief.

---

### Payroll Processing

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | /solutions/payroll-processing | - |
| **Template** | SOLUTION | - |
| **Target Keyword** | payroll services for small business | - |
| **Title Tag** | Payroll Processing for Small Employers \| Ledgerline Payroll | 59 |
| **Meta Description** | Discover Ledgerline payroll processing: weekly, biweekly or monthly payroll with direct deposit, from a registered IRS reporting agent. Contact us today. | 153 |
| **H1** | Weekly, Biweekly and Monthly Payroll Processing with Direct Deposit | - |

Sources: pay schedules and direct deposit from `solutions/payroll-processing.md`. The IRS reporting agent registration from `facts/trust.yaml#licences`. "Small employers" from `business/info.md`. The page plan keyword is `payroll processing services`. The view's read query is the shared homepage read, so the title and H1 lead with "payroll processing".

---

## Title Tag Guidelines Applied

The SEO title names the page's main concepts and entities, not necessarily as an exact match, and is persuasive.

- **Brand:** Included at end with ` | ` separator
- **Uniqueness:** Each page has a distinct title
- **Geography:** No city, state or region (national scope)

---

## Meta Description Guidelines Applied

1. **Length:** 150-160 characters
2. **Call to action:** Each ends with a contact CTA, matching the `cta-banner` section
3. **Keywords:** Included naturally, not stuffed
4. **Uniqueness:** Each page has a distinct description
5. **Claims:** Every claim comes from a business record. No speed, automation, pricing figure or state list is stated.

---

## H1 Guidelines Applied

- Each H1 names the page's main subject in plain words and differs in sentence form from the other page.
- The homepage H1 keeps the target keyword words ("payroll services", "small business") with the `business/info.md` qualifier "HR software".
- The solution H1 keeps "payroll processing" with the `solutions/payroll-processing.md` qualifiers (pay schedules, direct deposit).
- No H1 carries a place. National scope keeps states out of on-page headings that act as page titles. The hero copy names New York, New Jersey and Pennsylvania per its brief.

---

## Handoff Notes

- **Deliverable:** Meta mapping for 2 pages
- **Next Skill:** dev-build-astro
- **Schema Recommendations:** See `schema-recommendations.md`
- **Notes:** The page plan places `/solutions/payroll-processing` under `/solutions`, which is not a planned route. No title or H1 is planned for `/solutions`.
