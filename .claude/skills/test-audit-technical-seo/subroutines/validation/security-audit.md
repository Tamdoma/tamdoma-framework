# Subroutine: validation/security-audit

## Purpose

Check HTTPS, security headers, HTTP status codes, and redirect chains.

## When to Use

Invoke during Validation Mode (Step V6) of test-audit-technical-seo.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_url` | string | Yes | URL or path to audit |
| `mode` | string | Yes | "live-site" or "codebase" |

## Process

### HTTPS Verification

**Check for:**
- SSL certificate valid and not expired
- HTTP redirects to HTTPS (301, not 302)
- Mixed content warnings
- HSTS header present

### Security Headers Analysis

**Required Headers:**

| Header | Purpose | Severity if Missing |
|--------|---------|---------------------|
| Strict-Transport-Security | Force HTTPS | High |
| X-Content-Type-Options | Prevent MIME sniffing | Medium |
| X-Frame-Options | Prevent clickjacking | Medium |
| Content-Security-Policy | XSS protection | Medium |
| Referrer-Policy | Control referrer info | Low |

**Live Site Check:**
```bash
curl -I [URL] | grep -i "strict\|x-content\|x-frame\|content-security\|referrer"
```

**Codebase Check:**
- Check server config (nginx.conf, apache config)
- Check middleware/headers code
- Check meta tags for CSP

### HTTP Status Code Analysis

**Check for:**
- 200 OK on all content pages
- Proper 301 redirects (not 302 for permanent)
- 404 pages return 404 status (not 200)
- No 5xx server errors
- Redirect chains (max 2 hops)

### Redirect Chain Analysis

**Check for:**
- Single redirect (HTTP → HTTPS, non-www → www)
- No chains longer than 2 redirects
- No redirect loops
- Consistent trailing slash handling

### Mobile-First Considerations

**Check for:**
- Mobile and desktop serve same content
- No mobile-specific redirects blocking crawl
- Viewport meta tag present
- Touch targets adequate size

## Output

Returns security findings with severity and remediation steps.

## Validation

- [ ] HTTPS verified
- [ ] Security headers checked
- [ ] Status codes verified
- [ ] Redirect chains analyzed
- [ ] Each finding has evidence (headers, URLs)
- [ ] Each finding has remediation recommendation
