---
name: connectors/gsc-api
type: shared
version: "1.1.0"
description: |
  Makes authenticated calls to Google Search Console API.
  Handles OAuth 2.0 token refresh and API requests.
  Supports Search Analytics, Sitemaps, Sites, and URL Inspection.
---

# GSC API Connector

## Purpose

Makes authenticated calls to the Google Search Console API. Handles OAuth 2.0 token refresh automatically before each request. Skills invoke this subroutine when they need to query search analytics, manage sitemaps, verify sites, or inspect URLs.

## Prerequisites

The following environment variables MUST be configured:

| Variable | Description |
|----------|-------------|
| `GOOGLE_OAUTH_CLIENT_ID` | OAuth 2.0 client ID from Google Cloud Console |
| `GOOGLE_OAUTH_CLIENT_SECRET` | OAuth 2.0 client secret |
| `GOOGLE_OAUTH_REFRESH_TOKEN` | Refresh token from initial OAuth flow |

**Note:** Uses shared Google OAuth credentials (same as GTM and GA4 Admin APIs).

**Required OAuth Scopes:**
- `https://www.googleapis.com/auth/webmasters` (read/write access to Search Console)

See `/.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md` for detailed setup instructions.

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| `endpoint` | Yes | API path after base URL (site URLs encoded at call time) |
| `method` | No | HTTP method: GET, POST, PUT, DELETE (default: GET) |
| `body` | No | JSON body for POST/PUT requests |
| `api_version` | No | "v3" (default) for Sites/Sitemaps/Search Analytics, "inspection" for URL Inspection API |
| `halt_on_error` | No | If false, return error info instead of HALT (default: true) |

## API Base URLs

The GSC API has two base URLs:

| api_version | Base URL | Services |
|-------------|----------|----------|
| `v3` (default) | `https://www.googleapis.com/webmasters/v3/` | Sites, Sitemaps, Search Analytics |
| `inspection` | `https://searchconsole.googleapis.com/v1/` | URL Inspection |

## URL Encoding

Site URLs in endpoints must be URL-encoded. Store raw URLs and encode at call time:

| Raw URL | Encoded |
|---------|---------|
| `https://example.com/` | `https%3A%2F%2Fexample.com%2F` |
| `sc-domain:example.com` | `sc-domain%3Aexample.com` |

**Encoding at call time:**
```bash
# Caller encodes the site URL before passing to endpoint
ENCODED_SITE=$(python3 -c "import urllib.parse; print(urllib.parse.quote('${RAW_SITE_URL}', safe=''))")
# Then use: endpoint: sites/${ENCODED_SITE}
```

## Process

### Step 1: Validate Prerequisites

Check that required environment variables are set:

```bash
if [ -z "$GOOGLE_OAUTH_CLIENT_ID" ] || [ -z "$GOOGLE_OAUTH_CLIENT_SECRET" ] || [ -z "$GOOGLE_OAUTH_REFRESH_TOKEN" ]; then
  echo "HALT: MISSING_CREDENTIALS: Google OAuth environment variables not configured"
  exit 1
fi
```

**If missing:** `HALT: MISSING_CREDENTIALS: [list of missing vars]`

### Step 2: Refresh Access Token

Access tokens expire after 1 hour. Always refresh before making API calls.

```bash
ACCESS_TOKEN=$(curl -s -X POST "https://oauth2.googleapis.com/token" \
  -d "client_id=$GOOGLE_OAUTH_CLIENT_ID" \
  -d "client_secret=$GOOGLE_OAUTH_CLIENT_SECRET" \
  -d "refresh_token=$GOOGLE_OAUTH_REFRESH_TOKEN" \
  -d "grant_type=refresh_token" | jq -r '.access_token')
```

**Validation:**
- If `ACCESS_TOKEN` is empty or "null": `HALT: TOKEN_REFRESH_FAILED: Check OAuth credentials`
- If response contains `error`: `HALT: OAUTH_ERROR: [error description]`

### Step 3: Determine Base URL

```bash
if [ "${api_version}" == "inspection" ]; then
  BASE_URL="https://searchconsole.googleapis.com/v1"
else
  BASE_URL="https://www.googleapis.com/webmasters/v3"
fi
```

### Step 4: Call GSC API

Make the authenticated API call.

**GET request:**
```bash
HTTP_CODE=$(curl -sS -o /tmp/gsc_response.json -w "%{http_code}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  "${BASE_URL}/${endpoint}")

RESPONSE=$(cat /tmp/gsc_response.json)
```

**POST/PUT request:**
```bash
HTTP_CODE=$(curl -sS -o /tmp/gsc_response.json -w "%{http_code}" \
  -X ${method} \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "${body}" \
  "${BASE_URL}/${endpoint}")

RESPONSE=$(cat /tmp/gsc_response.json)
```

**DELETE request:**
```bash
HTTP_CODE=$(curl -sS -o /tmp/gsc_response.json -w "%{http_code}" \
  -X DELETE \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  "${BASE_URL}/${endpoint}")

RESPONSE=$(cat /tmp/gsc_response.json)
```

### Step 5: Handle Errors

```bash
if [ "$HTTP_CODE" -ge 400 ]; then
  if [ "${halt_on_error}" == "false" ]; then
    # Return error info to caller (non-blocking mode)
    echo "GSC_API_RESPONSE"
    echo "================"
    echo "Endpoint: ${endpoint}"
    echo "Method: ${method}"
    echo "API Version: ${api_version}"
    echo "Status: ERROR"
    echo "HTTP_Code: $HTTP_CODE"
    echo ""
    echo "--- RESPONSE ---"
    echo "$RESPONSE"
    echo "--- END RESPONSE ---"
    exit 0  # Exit cleanly, let caller handle
  else
    # Default: HALT on error
    echo "HALT: API returned HTTP $HTTP_CODE"
    echo "$RESPONSE"
    exit 1
  fi
fi
```

### Step 6: Return Response

Return the API response to the calling skill.

**Return format:**
```
GSC_API_RESPONSE
================
Endpoint: ${endpoint}
Method: ${method}
API Version: ${api_version}
Status: SUCCESS

--- RESPONSE ---
${RESPONSE}
--- END RESPONSE ---
```

## Error Handling

| Error | Default (halt_on_error: true) | Non-blocking (halt_on_error: false) |
|-------|-------------------------------|-------------------------------------|
| Missing credentials | `HALT: MISSING_CREDENTIALS` | `HALT: MISSING_CREDENTIALS` |
| Token refresh failed | `HALT: TOKEN_REFRESH_FAILED` | `HALT: TOKEN_REFRESH_FAILED` |
| API 401 Unauthorized | `HALT: UNAUTHORIZED` | `Status: ERROR`, `HTTP_Code: 401` |
| API 403 Forbidden | `HALT: FORBIDDEN` | `Status: ERROR`, `HTTP_Code: 403` |
| API 404 Not Found | `HALT: NOT_FOUND` | `Status: ERROR`, `HTTP_Code: 404` |
| API 429 Rate Limited | `HALT: RATE_LIMITED` | `Status: ERROR`, `HTTP_Code: 429` |
| Network failure | `HALT: NETWORK_ERROR` | `HALT: NETWORK_ERROR` |

**Note:** Credential and network errors always HALT (unrecoverable). API errors (4xx/5xx) respect `halt_on_error`.

## Usage from Skills

Skills invoke this subroutine for GSC operations:

```markdown
### Step N: List Verified Sites

Invoke subroutine: connectors/gsc-api
- endpoint: sites
- method: GET

Parse response to get site list.
```

**Non-blocking invocation (for optional checks):**
```markdown
Invoke subroutine: connectors/gsc-api
- endpoint: sites/{encoded_site_url}
- method: GET
- halt_on_error: false

Parse response:
IF response.Status == "ERROR":
  IF response.HTTP_Code == 403:
    # Site not verified - handle gracefully
  ELSE IF response.HTTP_Code == 404:
    # Site not found - handle gracefully
ELSE:
  # Success - process response
```

## Security Notes

- NEVER log or output the access token or refresh token
- NEVER include credentials in deliverables or logs
- Access tokens are short-lived (1 hour) for security
- If token refresh fails repeatedly, credentials may be revoked
- Audit all write operations (PUT, DELETE)

## Notes

- GSC API v3 is the current version for Sites/Sitemaps/Search Analytics
- URL Inspection uses a separate API (searchconsole.googleapis.com)
- Rate limits: 20 QPS per user, 200 QPM
- Site URLs must be URL-encoded in endpoints (encode at call time)
- Domain properties use `sc-domain:` prefix (e.g., `sc-domain:example.com`)
- Search Analytics data has a 3-day delay
- URL Inspection has a daily quota (check your API dashboard)

## See Also

- `connectors/gsc-api-cookbook.md` - Common endpoints and usage examples
- `connectors/setup/google-oauth.md` - OAuth setup instructions
- `connectors/_principles.md` - Connector design principles
