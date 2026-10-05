# Security & Technical Audit Guide

## Purpose

Evaluate HTTPS implementation, security headers, HTTP status codes, and redirect chains.

## HTTPS Implementation

| Check | Live Site Method | Codebase Method | Severity if Failed |
|-------|------------------|-----------------|-------------------|
| HTTPS enabled | Check protocol | Check config files | Critical |
| HTTP redirects to HTTPS | Fetch HTTP version | Check redirect rules | High |
| No mixed content | Scan for http:// resources | Grep for http:// URLs | High |
| Valid SSL certificate | Check cert validity | N/A | Critical |
| HSTS header present | Check response headers | Check middleware | Medium |

### Mixed Content Detection

**Live Site:**
1. Fetch page over HTTPS
2. Scan for `src="http://` or `href="http://` (non-HTTPS resources)

**Codebase:**
```bash
# Find hardcoded HTTP URLs
grep -r "http://" src/ --include="*.astro" --include="*.svelte" --include="*.ts" --include="*.js"
```

**Exclude:** External APIs that don't support HTTPS (rare, flag if found)

## Security Headers

| Header | Purpose | Severity if Missing |
|--------|---------|-------------------|
| Strict-Transport-Security (HSTS) | Force HTTPS | Medium |
| Content-Security-Policy (CSP) | Prevent XSS | Medium |
| X-Frame-Options | Prevent clickjacking | Low |
| X-Content-Type-Options | Prevent MIME sniffing | Low |
| Referrer-Policy | Control referrer info | Low |

### Detection Methods

**Live Site:**
```
1. Send an honest plain HTTP request to the page without a browser User-Agent
2. Inspect the response headers
3. Note presence/absence of each security header
```

**Codebase:**
```bash
# Check for security headers in middleware
grep -r "Strict-Transport-Security\|Content-Security-Policy\|X-Frame-Options" src/

# Check Astro middleware
cat src/middleware.ts || cat src/middleware/index.ts

# Check Vercel/Netlify headers config
cat vercel.json | grep -A 20 "headers"
cat netlify.toml | grep -A 20 "headers"
```

## HTTP Status Codes

| Status | Meaning | SEO Impact | Severity if Problematic |
|--------|---------|------------|------------------------|
| 200 | OK | Good | N/A |
| 301 | Permanent redirect | Consolidates link signals into the preferred URL | Check chains |
| 302 | Temporary redirect | May not pass equity | Medium |
| 404 | Not found | Wastes crawl budget | High if linked |
| 410 | Gone | Signals removal | N/A (intentional) |
| 500 | Server error | Blocks indexing | Critical |
| 503 | Service unavailable | Temporary issue | High if persistent |

### Status Code Audit

**Live Site:**
1. Fetch sitemap URLs
2. Check status code for each
3. Flag non-200 responses

**Codebase:**
1. Check for custom error pages (404.astro, 500.astro)
2. Verify error handling middleware

## Redirect Analysis

### Redirect Chain Detection

| Issue | Severity | Impact |
|-------|----------|--------|
| Chain 2+ redirects | Medium | Slower, loses equity |
| Chain 5+ redirects | High | May not be followed |
| Redirect loop | Critical | Page inaccessible |
| 302 instead of 301 | Medium | May not pass equity |

**Detection Method:**
1. Start with URL
2. Follow redirects, recording each hop
3. Flag chains > 1 hop

**Example Chain:**
```
http://example.com → 301 → https://example.com → 301 → https://www.example.com
(2 hops - flag as Medium)
```

### Redirect Best Practices

- Prefer 301 over 302 for permanent moves
- Single hop from old to new URL
- Update internal links to point directly to final URL
- Don't redirect to pages that redirect again

## Recommendations Format

```markdown
#### [SEC-001] Missing HTTPS Redirect
- **Location:** http://example.com
- **Issue:** HTTP version does not redirect to HTTPS
- **Evidence:** `curl -I http://example.com` returns 200, not 301
- **Impact:** Duplicate content, security warnings, lost ranking signals
- **Recommendation:** Add 301 redirect from HTTP to HTTPS in server config
- **Implementation Skill:** Server configuration (not skill-specific)

#### [SEC-002] Mixed Content Found
- **Location:** `/about`
- **Issue:** Page loads images over HTTP on HTTPS page
- **Evidence:**
  ```html
  <img src="http://example.com/team.jpg" />
  ```
- **Impact:** Browser security warnings, broken images in some browsers
- **Recommendation:** Update image URLs to use HTTPS or protocol-relative URLs
- **Implementation Skill:** dev-build-astro

#### [SEC-003] Redirect Chain Detected
- **Location:** `/old-service`
- **Issue:** 3-hop redirect chain
- **Evidence:**
  ```
  /old-service → 301 → /services/old → 301 → /services/plumbing → 301 → /services/plumbing/
  ```
- **Impact:** Slower page load, potential link equity loss
- **Recommendation:** Update redirect to go directly to final URL
- **Implementation Skill:** dev-build-astro (routing config)
```

## Report Section Format

```markdown
### Security & Technical

**HTTPS Status:** [Enabled/Not Enabled]
**Mixed Content:** [None Found/X issues]
**Security Headers:** [X/5 present]

| Header | Status |
|--------|--------|
| HSTS | Present/Missing |
| CSP | Present/Missing |
| X-Frame-Options | Present/Missing |
| X-Content-Type-Options | Present/Missing |
| Referrer-Policy | Present/Missing |

**Redirect Issues:** [X chains found]

**Findings:** [list findings]
```
