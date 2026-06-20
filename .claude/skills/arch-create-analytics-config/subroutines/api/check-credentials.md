---
name: api/check-credentials
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Checks API credentials and determines if API mode is enabled.
  Validates OAuth tokens and parent account IDs from integrations config.
inputs:
  required:
    - key: mode
      type: string
      description: "Execution mode from load-handoff ('plan' or 'apply')"
outputs:
  - key: api_mode
    type: string
    description: "Whether API calls are enabled ('enabled' or 'disabled')"
  - key: oauth.present
    type: boolean
    description: "Whether OAuth credentials were found"
  - key: integrations.present
    type: boolean
    description: "Whether integrations config was found"
  - key: integrations.gtm_parent_account
    type: string
    description: "GTM parent account ID from integrations config"
  - key: integrations.ga4_parent_account
    type: string
    description: "GA4 parent account ID from integrations config"
  - key: gsc.configured
    type: boolean
    description: "Whether GSC site URL is configured (optional)"
  - key: gsc.site_url
    type: string
    description: "URL-encoded GSC site URL"
---

# Check Credentials

## Purpose

Validates that API credentials are configured and determines if API calls can be made. Checks both environment variables and the integrations configuration file.

## When to Use

- After analyzing requirements
- Before any API calls
- To determine if `api_mode` should be "enabled" or "disabled"

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `mode` | From load-handoff | "plan" or "apply" |

---

## Process

### Step 1: Check OAuth Environment Variables

```bash
# Check for required OAuth credentials
OAUTH_CLIENT_ID = $GOOGLE_OAUTH_CLIENT_ID
OAUTH_CLIENT_SECRET = $GOOGLE_OAUTH_CLIENT_SECRET
OAUTH_REFRESH_TOKEN = $GOOGLE_OAUTH_REFRESH_TOKEN

oauth_present = (
  OAUTH_CLIENT_ID is not empty AND
  OAUTH_CLIENT_SECRET is not empty AND
  OAUTH_REFRESH_TOKEN is not empty
)

IF oauth_present:
  Log: "OAuth credentials: FOUND"
ELSE:
  Log: "OAuth credentials: MISSING"
  missing = []
  IF !OAUTH_CLIENT_ID: missing.push("GOOGLE_OAUTH_CLIENT_ID")
  IF !OAUTH_CLIENT_SECRET: missing.push("GOOGLE_OAUTH_CLIENT_SECRET")
  IF !OAUTH_REFRESH_TOKEN: missing.push("GOOGLE_OAUTH_REFRESH_TOKEN")
  Log: "Missing: {missing.join(', ')}"
```

### Step 2: Check Integrations Config

```
integrations_path = "/.spec/shared/business/integrations/google-analytics.yaml"

IF file exists at integrations_path:
  integrations = Read(integrations_path)

  gtm_parent_account = integrations.gtm?.parent_account_id
  ga4_parent_account = integrations.ga4?.parent_account_id

  integrations_present = (
    gtm_parent_account is not empty AND
    ga4_parent_account is not empty
  )

  IF integrations_present:
    Log: "Integrations config: FOUND"
    Log: "GTM Parent Account: {gtm_parent_account}"
    Log: "GA4 Parent Account: {ga4_parent_account}"
  ELSE:
    Log: "Integrations config: INCOMPLETE"
ELSE:
  integrations_present = false
  Log: "Integrations config: NOT FOUND at {integrations_path}"
```

### Step 2b: Check GSC Configuration (Optional)

```
gsc_site_url = integrations.gsc?.default_site_url

IF gsc_site_url is not empty:
  gsc_configured = true
  Log: "GSC: CONFIGURED (site: {gsc_site_url})"
ELSE:
  gsc_configured = false
  Log: "GSC: NOT CONFIGURED (optional)"
```

**Note:** GSC configuration is optional. The skill functions without it.

### Step 3: Determine API Mode

```
IF oauth_present AND integrations_present:
  api_mode = "enabled"
  Log: "API Mode: ENABLED (credentials and config found)"
ELSE:
  api_mode = "disabled"
  Log: "API Mode: DISABLED"

  IF !oauth_present:
    Log: "Reason: Missing OAuth credentials"
  IF !integrations_present:
    Log: "Reason: Missing or incomplete integrations config"
```

### Step 4: Validate Mode Compatibility

```
IF mode == "apply" AND api_mode == "disabled":
  HALT: MISSING_CREDENTIALS: API credentials required for apply mode. Use mode=plan to preview.

IF mode == "plan":
  Log: "Mode is 'plan' - API calls will be skipped"
```

### Step 5: Return Credentials Status

```
CREDENTIALS_CHECK
=================
API Mode: {api_mode}
Execution Mode: {mode}
OAuth: {oauth_present ? "configured" : "missing"}
Integrations: {integrations_present ? "configured" : "missing"}
GSC: {gsc_configured ? "configured" : "not configured (optional)"}

--- CREDENTIALS ---
api_mode: {api_mode}
oauth:
  present: {oauth_present}
  client_id: {oauth_present ? "***" : "MISSING"}
  client_secret: {oauth_present ? "***" : "MISSING"}
  refresh_token: {oauth_present ? "***" : "MISSING"}
integrations:
  present: {integrations_present}
  gtm_parent_account: {gtm_parent_account OR "MISSING"}
  ga4_parent_account: {ga4_parent_account OR "MISSING"}
gsc:
  configured: {gsc_configured}
  site_url: {gsc_site_url OR "NOT CONFIGURED"}
--- END CREDENTIALS ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `api_mode` | enum | "enabled" or "disabled" |
| `oauth.present` | boolean | OAuth credentials found |
| `integrations.present` | boolean | Integrations config found |
| `integrations.gtm_parent_account` | string | GTM parent account ID |
| `integrations.ga4_parent_account` | string | GA4 parent account ID |
| `gsc.configured` | boolean | GSC site URL configured (optional) |
| `gsc.site_url` | string | URL-encoded GSC site URL |

---

## Integrations Config Format

Expected format at `/.spec/shared/business/integrations/google-analytics.yaml`:

```yaml
gtm:
  parent_account_id: "accounts/123456789"

ga4:
  parent_account_id: "123456789"

# Optional
default_timezone: "America/Los_Angeles"
default_currency: "USD"
```

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_CREDENTIALS` | apply mode + no creds | `HALT: MISSING_CREDENTIALS: API credentials required...` |

---

## Downstream Effects

- `api_mode: disabled` → Skip API calls; build phase resolves the public analytics ID into the committed sink
- `api_mode: enabled` → Make real API calls, return actual IDs

---

## Validation

- [ ] OAuth environment variables checked
- [ ] Integrations config file checked
- [ ] api_mode determined correctly
- [ ] Mode compatibility validated
- [ ] Parent account IDs extracted (if present)
