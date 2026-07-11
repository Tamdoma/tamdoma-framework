# Crawling & Indexation Analysis Guide

## Purpose

Evaluate how search engines can discover and index the website's pages.

## Checklist

### Robots.txt

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Robots.txt exists | Honest HTTP request for `/robots.txt` without a browser User-Agent | Glob `**/robots.txt` | High |
| Syntax is valid | Parse and validate | Parse and validate | High |
| Not blocking important pages | Check Disallow rules | Check Disallow rules | Critical |
| Sitemap referenced | Look for `Sitemap:` directive | Look for `Sitemap:` directive | Medium |
| No conflicting rules | Check for contradictions | Check for contradictions | Medium |

**Common Issues:**
- `Disallow: /` blocking entire site
- Blocking CSS/JS files needed for rendering
- Staging `noindex` rules left in production
- Missing sitemap reference

### XML Sitemap

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Sitemap exists | Honest HTTP request for the sitemap URL without a browser User-Agent | Glob `**/sitemap*.xml` | High |
| Valid XML format | Parse XML | Parse XML | High |
| All URLs return 200 | Sample 10-20 URLs | N/A | High |
| No noindex pages included | Cross-reference | Cross-reference | Medium |
| Under 50MB / 50K URLs | Check size | Check size | Medium |
| Registered in robots.txt | Check robots.txt | Check robots.txt | Medium |

**Common Issues:**
- Sitemap contains 404 pages
- Sitemap contains redirected URLs
- Sitemap includes noindex pages
- Multiple sitemaps without sitemap index

### Canonical Tags

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Present on all pages | Sample pages | Grep for `rel="canonical"` | High |
| Self-referential where appropriate | Check canonical = page URL | Check templates | Medium |
| No conflicting canonicals | Compare across pages | N/A | High |
| No canonical to 404/redirect | Follow canonical URLs | N/A | Critical |

**Common Issues:**
- Missing canonical tags (duplicate content risk)
- Canonical pointing to different domain
- HTTP canonical on HTTPS page
- Canonical pointing to paginated page

### Noindex/Nofollow Tags

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| Important pages NOT noindexed | Check meta robots | Grep for `noindex` | Critical |
| Noindex/canonical conflict | Cross-reference | Cross-reference | High |
| Staging noindex removed | Check for patterns | Grep for staging patterns | Critical |

**Evidence Collection:**

For each finding, collect:
```
- URL or file path
- Current value (the problematic content)
- Expected value (what it should be)
- Screenshot or code snippet
```

## Recommendations Format

```markdown
#### [SEV-001] Robots.txt Blocking CSS Files
- **Location:** `/robots.txt`
- **Issue:** CSS files are blocked, preventing proper rendering
- **Evidence:**
  ```
  Disallow: /assets/css/
  ```
- **Impact:** Google cannot render pages correctly, affecting rankings
- **Recommendation:** Remove the CSS disallow rule or use `Allow:` directive
- **Implementation Skill:** dev-build-astro
```
