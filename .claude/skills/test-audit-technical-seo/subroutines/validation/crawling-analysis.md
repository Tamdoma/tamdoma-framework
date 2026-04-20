# Subroutine: validation/crawling-analysis

## Purpose

Analyze robots.txt, XML sitemap, canonical tags, and indexation directives.

## When to Use

Invoke during Validation Mode (Step V2) of test-audit-technical-seo.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_url` | string | Yes | URL or path to audit |
| `mode` | string | Yes | "live-site" or "codebase" |

## Process

### robots.txt Analysis

**Live Site Mode:**
```bash
curl [domain]/robots.txt
```

**Codebase Mode:**
```bash
cat public/robots.txt
# or
cat static/robots.txt
```

**Check for:**
- Disallow rules blocking important content
- Allow rules for resources (CSS, JS)
- Sitemap reference present
- User-agent specificity

### XML Sitemap Analysis

**Check for:**
- Sitemap exists at /sitemap.xml or referenced in robots.txt
- All important pages included
- No 4xx/5xx URLs in sitemap
- Lastmod dates present and accurate
- Proper XML formatting

### Canonical Tag Analysis

**Check each page for:**
- Canonical tag present in `<head>`
- Self-referencing canonical (correct)
- Cross-domain canonicals (flag for review)
- HTTP vs HTTPS consistency
- Trailing slash consistency

### Noindex/Nofollow Analysis

**Check for:**
- Appropriate noindex on utility pages (thank you, login)
- No noindex on important content pages
- Meta robots tag syntax correct
- X-Robots-Tag header usage

### Common Findings

| Finding | Severity | Impact |
|---------|----------|--------|
| robots.txt blocks CSS/JS | High | Rendering issues |
| Missing sitemap | Medium | Discovery delays |
| Missing canonical | Medium | Duplicate content |
| Noindex on content pages | Critical | Pages won't rank |
| Sitemap has 404 URLs | Medium | Crawl budget waste |

## Output

Returns crawling/indexation findings with severity and recommendations.

## Validation

- [ ] robots.txt analyzed
- [ ] Sitemap checked
- [ ] Canonical tags verified per page
- [ ] Noindex directives reviewed
- [ ] Each finding has evidence
- [ ] Each finding has severity
