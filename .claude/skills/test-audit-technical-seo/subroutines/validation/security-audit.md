---
name: security-audit
parent_skill: test-audit-technical-seo
inputs:
  required:
  - key: scope
    type: string
    description: Mode selector (setup|crawl|planning|validation|full|crawl-only|architecture-only|security-only)
  optional:
  - key: ia_path
    type: path
    description: Path to IA deliverable (planning mode)
  - key: target_url
    type: string
    description: Website URL or local project path (validation modes)
  - key: business_name
    type: string
    description: Business name for title formatting (optional)
  - key: business_type
    type: string
    description: Business type (PLB, SAB, B2B, B2C, D2C, marketplace)
  - key: business_scope
    type: string
    description: Planning scope override (LOCAL, NATIONAL, ECOMMERCE). Auto-detected from business_type if omitted.
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon. Loads ecommerce schema/meta subroutines additionally.
  - key: business_schema_type
    type: string
    description: Specific Schema.org type for local planning mode (e.g., Electrician, Dentist, Attorney). Required when scope=planning and business_scope=LOCAL.
  - key: pages
    type: array
    items_type: string
    description: Specific URLs to audit (optional)
  - key: prior_meta_mapping
    type: path
    description: Planning output path for implementation verification (optional)
  - key: prior_audit_path
    type: path
    description: Prior audit path for comparison (optional)
  - key: analytics_config_path
    type: path
    description: Analytics config path used by validation/security-audit to read security.csp_hints when analytics is in scope
  variants:
  - when:
      scope: setup
    optional:
    - key: target_url
      type: string
      description: Target website URL if already known during preflight
  - when:
      scope: crawl
    required:
    - key: target_url
      type: string
      description: Website URL to crawl through the SEO Spider integration
  - when:
      scope: planning
    required:
    - key: ia_path
      type: path
      description: Path to IA deliverable (architecture.md)
    optional:
    - key: business_schema_type
      type: string
      description: Specific Schema.org type (e.g., Electrician, Dentist). Required for LOCAL scope only.
  - when:
      scope: validation
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: full
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: crawl-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: architecture-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
  - when:
      scope: security-only
    required:
    - key: target_url
      type: string
      description: Website URL or local project path
---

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
| `analytics_config_path` | string | No | Path to analytics-config.yaml when analytics is in scope |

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
| Strict-Transport-Security | Force HTTPS | Medium |
| X-Content-Type-Options | Prevent MIME sniffing | Low |
| X-Frame-Options | Prevent clickjacking | Low |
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

**Analytics CSP Completeness Check:**
- Applies in both live-site and codebase modes after the CSP is located from the live response header, server config, middleware/headers code, or meta tag.
- When analytics is in scope, read `security.csp_hints` from `analytics_config_path`; in codebase mode, if no path is provided, locate `analytics-config.yaml` in the audited project.
- Compare each `security.csp_hints` directive against the located CSP. An origin is allowed when it appears in that directive, or when the directive is absent and the origin appears in `default-src`.
- Emit a blocking High finding when an analytics CSP hint origin is missing from the emitted CSP. Name each missing directive and origin.
- Emit a distinct blocking High finding when analytics is in scope but the analytics config or `security.csp_hints` oracle cannot be found or parsed. Do not emit this finding for a no-analytics audit with no oracle expected.

**Analytics CSP Completeness Findings:**

| Finding | Severity | Required When |
|---------|----------|---------------|
| Missing analytics CSP origin | High | Any `security.csp_hints` origin is absent from the named directive and from `default-src` fallback |
| Missing analytics CSP oracle | High | `analytics_config_path` is provided, or analytics config is discoverable/enabled, but `security.csp_hints` cannot be read |

**Analytics CSP Completeness Fixtures:**

| Fixture | Oracle | Located CSP | Expected Result |
|---------|--------|-------------|-----------------|
| missing required origin | `connect_src: [self, https://region1.google-analytics.com]` | `default-src 'self'; connect-src 'self' https://www.google-analytics.com` | High: missing `https://region1.google-analytics.com` in `connect-src` |
| complete named directives | `img_src: [self, https://www.googletagmanager.com]`; `style_src: [self, https://www.googletagmanager.com]`; `frame_src: [self, https://www.googletagmanager.com]` | `default-src 'self'; img-src 'self' https://www.googletagmanager.com; style-src 'self' https://www.googletagmanager.com; frame-src 'self' https://www.googletagmanager.com` | No analytics CSP completeness finding |
| default-src fallback | `connect_src: [self, https://region1.google-analytics.com]` | `default-src 'self' https://region1.google-analytics.com` | No analytics CSP completeness finding because `connect-src` is absent and `default-src` permits the origin |

### HTTP Status Code Analysis

**Check for:**
- 200 OK on all content pages
- Proper 301 redirects (not 302 for permanent)
- 404 pages return 404 status (not 200)
- No 5xx server errors
- Redirect chains (flag chains of 2+ hops)

### Redirect Chain Analysis

**Check for:**
- Single redirect (HTTP → HTTPS, non-www → www)
- No chains longer than 1 redirect (2-4 hops: Medium, 5+: High)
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
