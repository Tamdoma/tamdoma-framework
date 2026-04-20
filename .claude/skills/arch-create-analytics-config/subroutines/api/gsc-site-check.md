---
name: api/gsc-site-check
parent_skill: arch-create-analytics-config
version: "1.1.0"
description: |
  Verifies GSC site status and lists existing sitemaps.
  Optional subroutine - analytics config works without GSC.
  Uses non-blocking mode to handle 403/404 gracefully.
inputs:
  required:
    - key: gsc_site_url
      type: string
      description: "Raw site URL from check-credentials integrations config (not encoded)"
outputs:
  - key: site_verified
    type: boolean
    description: "Whether the site is verified in Google Search Console"
  - key: verification_status
    type: string
    description: "Verification status (VERIFIED, NOT_VERIFIED, NOT_FOUND, ERROR)"
  - key: permission_level
    type: string
    description: "GSC permission level (siteOwner, siteFullUser, siteRestrictedUser)"
  - key: sitemaps_count
    type: number
    description: "Number of sitemaps registered for the site"
  - key: sitemaps
    type: array
    description: "List of sitemap details (path, type, last_submitted, errors, warnings)"
---

# GSC Site Check

## Purpose

Verifies that a site is verified in Google Search Console and retrieves existing sitemap information. This is an optional enhancement - the analytics configuration skill works without GSC integration.

## When to Use

- After credentials check confirms GSC is configured
- In apply mode only (plan mode skips API calls)
- Before generating analytics config (to include GSC status)
- To verify site ownership before creating analytics resources

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `gsc_site_url` | From check-credentials | Raw site URL from integrations config (not encoded) |

---

## Process

### Step 1: Encode Site URL

Site URLs must be URL-encoded for the API endpoint.

```bash
# Encode raw URL for API call
ENCODED_SITE=$(python3 -c "import urllib.parse; print(urllib.parse.quote('${gsc_site_url}', safe=''))")
```

### Step 2: Verify Site is in GSC

```markdown
Invoke subroutine: connectors/gsc-api
- endpoint: sites/{ENCODED_SITE}
- method: GET
- halt_on_error: false
```

**Parse response:**
```
IF response.Status == "ERROR":
  IF response.HTTP_Code == 403:
    site_verified = false
    verification_status = "NOT_VERIFIED"
    Log: "GSC: Site not verified or no access"
  ELSE IF response.HTTP_Code == 404:
    site_verified = false
    verification_status = "NOT_FOUND"
    Log: "GSC: Site not found in Search Console"
  ELSE:
    site_verified = false
    verification_status = "ERROR"
    Log: "GSC: Error checking site - HTTP {response.HTTP_Code}"
ELSE:
  site_verified = true
  permission_level = response.permissionLevel
  verification_status = "VERIFIED"
  Log: "GSC: Site verified (permission: {permission_level})"
```

### Step 3: List Sitemaps (if verified)

```
IF site_verified:
  Invoke subroutine: connectors/gsc-api
  - endpoint: sites/{ENCODED_SITE}/sitemaps
  - method: GET
  - halt_on_error: false

  IF response.Status == "ERROR":
    sitemaps = []
    Log: "GSC: Could not retrieve sitemaps"
  ELSE:
    sitemaps = []
    FOR each sitemap in response.sitemap:
      sitemaps.push({
        path: sitemap.path,
        type: sitemap.type,
        last_submitted: sitemap.lastSubmitted,
        is_pending: sitemap.isPending,
        errors: sitemap.errors,
        warnings: sitemap.warnings,
        indexed: sitemap.contents[0]?.indexed,
        submitted: sitemap.contents[0]?.submitted
      })

    Log: "GSC: Found {sitemaps.length} sitemap(s)"
ELSE:
  sitemaps = []
```

### Step 4: Return GSC Status

```
GSC_SITE_CHECK
==============
Site URL: {gsc_site_url}
Encoded URL: {ENCODED_SITE}
Verification Status: {verification_status}
Permission Level: {permission_level OR "N/A"}

--- SITEMAPS ---
{FOR each sitemap in sitemaps:}
- {sitemap.path}
  Type: {sitemap.type}
  Submitted: {sitemap.submitted} | Indexed: {sitemap.indexed}
  Errors: {sitemap.errors} | Warnings: {sitemap.warnings}
{END FOR}
{IF sitemaps.length == 0:}
No sitemaps found
{END IF}
--- END SITEMAPS ---

--- GSC STATUS ---
site_verified: {site_verified}
verification_status: {verification_status}
permission_level: {permission_level OR null}
sitemaps_count: {sitemaps.length}
sitemaps: {sitemaps}
--- END GSC STATUS ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `site_verified` | boolean | True if site is verified in GSC |
| `verification_status` | enum | VERIFIED, NOT_VERIFIED, NOT_FOUND, ERROR |
| `permission_level` | string | GSC permission level (siteOwner, siteFullUser, siteRestrictedUser) |
| `sitemaps_count` | number | Number of sitemaps registered |
| `sitemaps` | array | List of sitemap details |

---

## Error Handling

| Error | Condition | Behavior |
|-------|-----------|----------|
| `NOT_VERIFIED` | 403 response | Return site_verified=false, continue |
| `NOT_FOUND` | 404 response | Return site_verified=false, continue |
| `ERROR` | Other 4xx/5xx | Return site_verified=false, continue |
| `NETWORK_ERROR` | Connection failed | HALT (connector handles) |

**Note:** This subroutine is non-blocking. API errors (4xx/5xx) do not halt the parent skill execution. Only network/credential errors halt.

---

## Downstream Effects

- `site_verified: true` -> Include GSC status in analytics config
- `site_verified: false` -> Skip GSC integration, config still valid
- Sitemap info can inform implementation guide recommendations

---

## Validation

- [ ] Raw site URL encoded at call time
- [ ] API response parsed correctly (Status field checked)
- [ ] Sitemaps listed (if site verified)
- [ ] Non-blocking on API errors (403/404)
