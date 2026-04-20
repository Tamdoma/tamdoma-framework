# Severity Classification Guide

## Purpose

Define severity levels, verdict rules, and finding categorization for technical SEO audits.

## Severity Levels

| Severity | Definition | SEO Impact | Action Required |
|----------|------------|------------|-----------------|
| **Critical** | Blocks indexing or causes immediate SEO damage | Severe - prevents ranking entirely | Must fix before launch |
| **High** | Significant negative impact on rankings or UX | Major - affects multiple pages or core functionality | Fix as priority |
| **Medium** | Best practice violation or suboptimal implementation | Moderate - may affect some rankings | Should fix |
| **Low** | Minor optimization opportunity | Minimal - polish item | Optional improvement |

## Severity Assignment by Category

### Crawling & Indexation

| Issue | Severity | Rationale |
|-------|----------|-----------|
| Robots.txt blocking entire site | Critical | No pages indexed |
| Robots.txt blocking important pages | Critical | Key pages not indexed |
| Missing XML sitemap | High | Discovery issues |
| Sitemap contains 404 pages | High | Wasted crawl budget |
| Missing canonical tags | High | Duplicate content risk |
| Canonical to 404/redirect | Critical | Signals broken |
| Missing self-referential canonical | Medium | Not critical but recommended |
| Sitemap not in robots.txt | Medium | Discovery may be slower |

### Site Architecture

| Issue | Severity | Rationale |
|-------|----------|-----------|
| Orphan pages (no links) | High | Won't be discovered |
| Important pages 5+ clicks deep | Medium | Less crawl priority |
| No breadcrumbs | Medium | UX and navigation signals |
| Poor URL structure | Medium | Less keyword relevance |
| Inconsistent URL format | Low | Minor issue |

### Schema & Structured Data

| Issue | Severity | Rationale |
|-------|----------|-----------|
| Invalid JSON syntax | Critical | Schema ignored entirely |
| Missing required schema fields | High | Rich results won't display |
| No Organization schema on homepage | High | Knowledge panel missed |
| Missing recommended fields | Medium | Reduced rich result quality |
| Schema type mismatch | Medium | Wrong rich result |

### Security & Technical

| Issue | Severity | Rationale |
|-------|----------|-----------|
| No HTTPS | Critical | Ranking penalty, security warnings |
| Mixed content | High | Security warnings, broken resources |
| 500 errors on key pages | Critical | Pages not indexed |
| 404 on important pages | High | Lost rankings |
| Redirect chains (5+) | High | May not be followed |
| Redirect chains (2-4) | Medium | Slows crawling |
| Missing security headers | Medium | Security best practice |
| 302 instead of 301 | Medium | May not pass equity |

### Mobile Indexing

| Issue | Severity | Rationale |
|-------|----------|-----------|
| Missing viewport | High | Mobile rendering broken |
| Fixed-width viewport | High | Horizontal scroll required |
| Content hidden on mobile | High | Not indexed by mobile-first |
| Different content on mobile | Medium | Indexing may vary |

### On-Page Elements

| Issue | Severity | Rationale |
|-------|----------|-----------|
| Missing H1 | High | Page topic unclear |
| Multiple H1s | Medium | Hierarchy unclear |
| Missing title tag | High | No title in search results |
| Duplicate title tags | High | Pages compete with each other |
| Title too long | Medium | Truncated in results |
| Missing meta description | Medium | Auto-generated snippets |
| Duplicate meta descriptions | Medium | Missed unique messaging |

### International SEO

| Issue | Severity | Rationale |
|-------|----------|-----------|
| Missing hreflang on multilingual | High | Wrong language in results |
| Non-reciprocal hreflang | High | Tags may be ignored |
| Invalid language codes | High | Tags ignored |
| Missing x-default | Medium | No fallback defined |

## Verdict Rules

Determine overall verdict based on finding counts:

| Condition | Verdict | Meaning |
|-----------|---------|---------|
| Critical > 0 | `critical-issues` | Site has blocking issues that prevent proper indexing |
| High > 3 | `needs-work` | Multiple significant issues requiring attention |
| High > 0 AND Medium > 5 | `needs-work` | Combination of issues indicates systemic problems |
| High > 0 | `needs-work` | At least one significant issue |
| Medium > 10 | `needs-work` | Too many best practice violations |
| Otherwise | `pass` | Site is in good technical SEO health |

## Finding Format

Each finding should follow this structure:

```markdown
#### [SEV-NNN] Brief Title

- **Category:** [Crawling|Architecture|Schema|Security|Mobile|OnPage|International]
- **Location:** [URL or file path]
- **Issue:** [Clear description of the problem]
- **Evidence:**
  ```
  [Code snippet, header output, or screenshot description]
  ```
- **Impact:** [Why this matters for SEO]
- **Recommendation:** [Specific fix action]
- **Implementation Skill:** [dev-build-astro|Server config]
```

## Finding ID Format

Use category prefixes for finding IDs:

| Category | Prefix | Example |
|----------|--------|---------|
| Crawling & Indexation | CRAWL | CRAWL-001 |
| Site Architecture | ARCH | ARCH-001 |
| Schema & Structured Data | SCHEMA | SCHEMA-001 |
| Security & Technical | SEC | SEC-001 |
| Mobile Indexing | MOB | MOB-001 |
| On-Page Elements | ONPAGE | ONPAGE-001 |
| International SEO | I18N | I18N-001 |

## Report Summary Table

Include this table at the top of every audit report:

```markdown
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
**Rationale:** [1-2 sentence explanation]
```

## Dimension Status Rules

For each dimension:
- `pass` - No Critical or High issues, fewer than 5 Medium issues
- `fail` - Any Critical or High issues, or 5+ Medium issues
- `n/a` - Dimension not applicable (e.g., International SEO for single-language site)
