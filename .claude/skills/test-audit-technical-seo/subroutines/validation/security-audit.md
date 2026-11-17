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
  - key: dist_root
    type: path
    description: Published build root whose `_headers`/`csp-policy.json` hold the compiled policy of the build identity (codebase mode)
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
    - key: page_plan_path
      type: path
      description: IA page plan (page-plan.yaml); its routes[] are the planned pages.
    - key: wireframes_path
      type: path
      description: Wireframes dir, read per route through read-wireframes.ts.
    - key: business_data_path
      type: path
      description: Client business folder.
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
| `dist_root` | path | No | Published build root for the effective CSP policy check (codebase mode) |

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

**Effective CSP Policy Check:**
- Applies in both modes. The effective policy is every enforced CSP: all served `Content-Security-Policy` header policies (a comma-joined header value is a policy list) plus each `<meta http-equiv="Content-Security-Policy">` on the page. A request blocked by any enforced policy is a finding.
- Codebase mode: run the effective-policy CLI over the published build identity:
  ```bash
  bun .claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts --built --dist-root <published build root> --project-root <audited project root> --base-url <site origin>
  ```
  Use the exact published build root supplied as `dist_root`; if it is missing, report a named input error. Do not discover another directory or rebuild. Resolve the site origin from `.build-published.json` `site` or the project's configured production URL. Exit 0 is clean, exit 1 prints findings JSON, exit 2 is a usage/parse error (a missing, non-directory, empty, or unpublished/foreign dist root is a named error).
- Live-site mode: collect the external request URLs each page makes (script/link/img/iframe/media/embed/object sources, form actions, inline style attributes and `<style>` blocks, CSS `url()`/`@import`) and evaluate each against the served header and meta policies on the CSP3 fallback chains (`script-src-elem` → `script-src` → `default-src`, `style-src-elem`/`style-src-attr` → `style-src` → `default-src`, `frame-src` → `child-src` → `default-src`, `img-src`/`font-src`/`media-src`/`object-src`/`connect-src` → `default-src`, `form-action` alone; the first directive present in a policy governs). A capture file (`{ "routes": [{ "path", "status", "headers", "body" }] }`) can be replayed with `--served --capture <file.json> [--base-url <site origin>]`.
- Each finding names route, request URL, request kind, governing directive, and policy source (`header` or `meta`).

**Effective CSP Policy Findings:**

| Finding | Severity | Required When |
|---------|----------|---------------|
| Blocked request | High | A page request URL falls outside the sources of its governing directive in any enforced policy; names route, request URL, request kind, directive, policy source |
| Review-only origin in production policy | High | A Lens review origin (`https://lens.tamdoma.ai` or the `*.workers.dev` review origins) appears in any directive of a production header or meta policy; names the origin and directive |
| No published build to check | Medium | Codebase mode and the required `dist_root` input is unavailable |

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
