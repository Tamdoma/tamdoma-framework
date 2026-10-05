---
created: [YYYY-MM-DD]
skill: test-audit-technical-seo
version: 1.0.0
target: [URL or project path]
audit_mode: [live-site|codebase]
scope: [validation|full|crawl-only|architecture-only|security-only]
status: complete
verdict: [pass|needs-work|critical-issues]
---

# Technical SEO Audit: [Domain/Project Name]

## Executive Summary

| Dimension | Status | Critical | High | Medium | Low |
|-----------|--------|----------|------|--------|-----|
| Crawling & Indexation | [pass/fail] | [n] | [n] | [n] | [n] |
| Site Architecture | [pass/fail] | [n] | [n] | [n] | [n] |
| Schema & Structured Data | [pass/fail] | [n] | [n] | [n] | [n] |
| Security & Technical | [pass/fail] | [n] | [n] | [n] | [n] |
| Mobile Indexing | [pass/fail] | [n] | [n] | [n] | [n] |
| On-Page SEO Elements | [pass/fail] | [n] | [n] | [n] | [n] |
| International SEO | [pass/fail/n-a] | [n] | [n] | [n] | [n] |
| **TOTAL** | | [n] | [n] | [n] | [n] |

**Verdict:** [pass|needs-work|critical-issues]

**Rationale:** [1-2 sentence explanation of verdict]

**Meta Mapping:** See companion deliverable at `[path-to-meta-mapping.md]`

---

## Critical Findings

### [CRIT-NNN] [Brief Title]

- **Category:** [Crawling|Architecture|Schema|Security|Mobile|OnPage|International]
- **Location:** [URL or file path]
- **Issue:** [Clear description of the problem]
- **Evidence:**
  ```
  [Code snippet, header output, or relevant data]
  ```
- **Impact:** [Why this matters for SEO]
- **Recommendation:** [Specific fix action]
- **Implementation Skill:** [dev-build-astro]

---

## High Findings

### [HIGH-NNN] [Brief Title]

- **Category:** [category]
- **Location:** [URL or file path]
- **Issue:** [description]
- **Evidence:**
  ```
  [relevant data]
  ```
- **Impact:** [SEO impact]
- **Recommendation:** [specific fix]
- **Implementation Skill:** [skill name]

---

## Medium Findings

### [MED-NNN] [Brief Title]

- **Category:** [category]
- **Location:** [URL or file path]
- **Issue:** [description]
- **Recommendation:** [specific fix]
- **Implementation Skill:** [skill name]

---

## Low Findings

### [LOW-NNN] [Brief Title]

- **Location:** [URL or file path]
- **Issue:** [description]
- **Recommendation:** [optional improvement]

---

## Dimension Details

### Crawling & Indexation

**Robots.txt:** [Present/Missing/Issues]
**XML Sitemap:** [Present/Missing/Issues]
**Canonical Tags:** [Implemented/Missing/Partial]

| Check | Status | Notes |
|-------|--------|-------|
| Robots.txt exists | [Pass/Fail] | [notes] |
| Sitemap exists | [Pass/Fail] | [notes] |
| Sitemap in robots.txt | [Pass/Fail] | [notes] |
| Canonical tags present | [Pass/Fail] | [notes] |
| No important pages blocked | [Pass/Fail] | [notes] |

### Site Architecture

**URL Structure:** [Clean/Issues]
**Internal Linking:** [Strong/Weak/Issues]
**Orphan Pages:** [None/X found]

| Check | Status | Notes |
|-------|--------|-------|
| Clean URLs | [Pass/Fail] | [notes] |
| Key pages within 3 clicks | [Pass/Fail] | [notes] |
| No orphan pages | [Pass/Fail] | [notes] |
| Breadcrumbs present | [Pass/Fail] | [notes] |

### Schema & Structured Data

**Schema Types Found:** [list types]
**Validation Status:** [Valid/Errors]

| Schema Type | Pages | Status | Notes |
|-------------|-------|--------|-------|
| Organization | [n] | [Valid/Invalid/Missing] | [notes] |
| LocalBusiness | [n] | [Valid/Invalid/Missing] | [notes] |
| Article | [n] | [Valid/Invalid/Missing] | [notes] |
| BreadcrumbList | [n] | [Valid/Invalid/Missing] | [notes] |

| Check | Status | Notes |
|-------|--------|-------|
| Self-contained schemas (no dangling @id) | [Pass/Fail] | [notes] |
| Consistent organization @id across pages | [Pass/Fail] | [notes] |

### Security & Technical

**HTTPS:** [Enabled/Issues]
**Security Headers:** [X/5 present]
**Redirects:** [Clean/Chains found]

| Check | Status | Notes |
|-------|--------|-------|
| HTTPS enabled | [Pass/Fail] | [notes] |
| HTTP redirects to HTTPS | [Pass/Fail] | [notes] |
| No mixed content | [Pass/Fail] | [notes] |
| HSTS header | [Present/Missing] | [notes] |
| No redirect chains | [Pass/Fail] | [notes] |

### Mobile Indexing

**Viewport:** [Correct/Missing/Issues]
**Content Parity:** [Yes/No/Partial]

| Check | Status | Notes |
|-------|--------|-------|
| Viewport meta tag | [Pass/Fail] | [notes] |
| Mobile content matches desktop | [Pass/Fail] | [notes] |
| No content hidden on mobile | [Pass/Fail] | [notes] |

### On-Page SEO Elements

**Title Tags:** [X pages audited]
**Meta Descriptions:** [X pages audited]
**H1 Tags:** [X pages audited]

| Check | Status | Notes |
|-------|--------|-------|
| All pages have title | [Pass/Fail] | [notes] |
| Titles unique | [Pass/Fail] | [notes] |
| All pages have meta description | [Pass/Fail] | [notes] |
| One H1 per page | [Pass/Fail] | [notes] |

### International SEO

**Status:** [Applicable/N/A - single language site]
**Languages Detected:** [list or N/A]

| Check | Status | Notes |
|-------|--------|-------|
| Hreflang tags present | [Pass/Fail/N/A] | [notes] |
| Self-referential tags | [Pass/Fail/N/A] | [notes] |
| Reciprocal tags | [Pass/Fail/N/A] | [notes] |
| x-default specified | [Pass/Fail/N/A] | [notes] |

---

## Priority Recommendations

Ranked by impact and effort:

| Priority | Issue | Category | Effort | Impact |
|----------|-------|----------|--------|--------|
| 1 | [issue] | [category] | [S/M/L] | [S/M/L] |
| 2 | [issue] | [category] | [S/M/L] | [S/M/L] |
| 3 | [issue] | [category] | [S/M/L] | [S/M/L] |

---

## Pages Audited

| URL | Title | Issues |
|-----|-------|--------|
| [url] | [current title] | [finding IDs] |
| [url] | [current title] | [finding IDs] |

---

## Handoff Notes

- **Completed:** [what was audited - pages, dimensions covered]
- **Decisions:** [scope choices, sampling methodology, severity classifications]
- **Open:** [items requiring manual verification, areas not covered]
- **Implementation Skill:** [dev-build-astro]
- **Related Deliverable:** Meta Mapping at [path]
