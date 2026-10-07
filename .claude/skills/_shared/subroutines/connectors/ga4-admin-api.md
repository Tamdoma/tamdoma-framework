---
name: connectors/ga4-admin-api
type: shared
version: "1.0.0"
description: |
  Makes authenticated calls to Google Analytics Admin API.
  Handles OAuth 2.0 token refresh and API requests for creating
  properties, data streams, and managing GA4 configurations.
---

# GA4 Admin API Connector

## Purpose

Makes authenticated calls to the Google Analytics Admin API. Handles OAuth 2.0 token refresh automatically before each request. Skills invoke this subroutine when they need to create GA4 properties, data streams, or manage GA4 configurations programmatically.

## Prerequisites

The following environment variables MUST be configured:

| Variable | Description |
|----------|-------------|
| `GOOGLE_OAUTH_CLIENT_ID` | OAuth 2.0 client ID from Google Cloud Console |
| `GOOGLE_OAUTH_CLIENT_SECRET` | OAuth 2.0 client secret |
| `GOOGLE_OAUTH_REFRESH_TOKEN` | Refresh token from initial OAuth flow |

**Note:** These are shared with the GTM and GSC APIs - one OAuth app with all required scopes is recommended.

**Required OAuth Scopes:**
- `https://www.googleapis.com/auth/analytics.edit` (create/modify properties)
- `https://www.googleapis.com/auth/analytics.readonly` (read properties)

**Setup (one-time, manual):**
1. Create Google Cloud Project (or use existing)
2. Enable Analytics Admin API
3. Create OAuth 2.0 credentials (Desktop app type)
4. Add required scopes to OAuth consent screen
5. Complete OAuth flow to get refresh token
6. Store credentials in environment variables

See `/.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md` for detailed setup instructions.

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| `endpoint` | Yes | API path after `/v1beta/` (e.g., "properties", "properties/{id}/dataStreams") |
| `method` | No | HTTP method: GET, POST, PATCH, DELETE (default: GET) |
| `body` | No | JSON body for POST/PATCH requests |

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

### Step 3: Call GA4 Admin API

Make the authenticated API call.

**GET request:**
```bash
HTTP_CODE=$(curl -sS -o /tmp/ga4_response.json -w "%{http_code}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  "https://analyticsadmin.googleapis.com/v1beta/${endpoint}")

RESPONSE=$(cat /tmp/ga4_response.json)

if [ "$HTTP_CODE" -ge 400 ]; then
  echo "HALT: API returned HTTP $HTTP_CODE"
  echo "$RESPONSE"
  exit 1
fi
```

**POST/PATCH request:**
```bash
HTTP_CODE=$(curl -sS -o /tmp/ga4_response.json -w "%{http_code}" \
  -X ${method} \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "${body}" \
  "https://analyticsadmin.googleapis.com/v1beta/${endpoint}")

RESPONSE=$(cat /tmp/ga4_response.json)

if [ "$HTTP_CODE" -ge 400 ]; then
  echo "HALT: API returned HTTP $HTTP_CODE"
  echo "$RESPONSE"
  exit 1
fi
```

### Step 4: Return Response

Return the API response to the calling skill.

**Return format:**
```
GA4_ADMIN_API_RESPONSE
======================
Endpoint: ${endpoint}
Method: ${method}
Status: SUCCESS | ERROR

--- RESPONSE ---
${RESPONSE}
--- END RESPONSE ---
```

## Error Handling

| Error | Response |
|-------|----------|
| Missing credentials | `HALT: MISSING_CREDENTIALS: [list]` |
| Token refresh failed | `HALT: TOKEN_REFRESH_FAILED: [error]` |
| API 401 Unauthorized | `HALT: UNAUTHORIZED: Token may be revoked` |
| API 403 Forbidden | `HALT: FORBIDDEN: Insufficient permissions or scope` |
| API 404 Not Found | `HALT: NOT_FOUND: ${endpoint}` |
| API 429 Rate Limited | `HALT: RATE_LIMITED: Retry after delay` |
| Network failure | `HALT: NETWORK_ERROR: Unable to reach GA4 Admin API` |

## Usage from Skills

Skills invoke this subroutine for GA4 Admin operations:

```markdown
### Step N: Create GA4 Property

Invoke subroutine: connectors/ga4-admin-api
- endpoint: properties
- method: POST
- body: {"parent": "accounts/123456789", "displayName": "My Property", "timeZone": "America/Los_Angeles", "currencyCode": "USD"}

Parse response to get property name (e.g., "properties/123456789").
```

**Invocation pattern:**
```markdown
Invoke subroutine: connectors/ga4-admin-api
- endpoint: properties/123456789/dataStreams
- method: POST
- body: {"type": "WEB_DATA_STREAM", "webStreamData": {"defaultUri": "https://example.com"}, "displayName": "Web Stream"}
```

## Common Endpoints

| Operation | Endpoint | Method | Description |
|-----------|----------|--------|-------------|
| List accounts | `accounts` | GET | List all GA4 accounts |
| Create property | `properties` | POST | Create new GA4 property |
| Get property | `properties/{propertyId}` | GET | Get property details |
| List properties | `accounts/{accountId}/properties` | GET | List properties under account |
| Create data stream | `properties/{propertyId}/dataStreams` | POST | Create web data stream |
| List data streams | `properties/{propertyId}/dataStreams` | GET | List data streams for property |
| Get data stream | `properties/{propertyId}/dataStreams/{streamId}` | GET | Get data stream details |

## Example: Create GA4 Property

**Input:**
- endpoint: `properties`
- method: `POST`
- body:
```json
{
  "parent": "accounts/987654321",
  "displayName": "My Client Website",
  "timeZone": "America/Los_Angeles",
  "currencyCode": "USD",
  "industryCategory": "BUSINESS_AND_INDUSTRIAL_MARKETS"
}
```

**Step 2 (token refresh):**
```bash
curl -s -X POST "https://oauth2.googleapis.com/token" \
  -d "client_id=$GOOGLE_OAUTH_CLIENT_ID" \
  -d "client_secret=$GOOGLE_OAUTH_CLIENT_SECRET" \
  -d "refresh_token=$GOOGLE_OAUTH_REFRESH_TOKEN" \
  -d "grant_type=refresh_token"
```

**Step 3 (API call):**
```bash
curl -s -X POST \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"parent": "accounts/987654321", "displayName": "My Client Website", "timeZone": "America/Los_Angeles", "currencyCode": "USD"}' \
  "https://analyticsadmin.googleapis.com/v1beta/properties"
```

**Return:**
```
GA4_ADMIN_API_RESPONSE
======================
Endpoint: properties
Method: POST
Status: SUCCESS

--- RESPONSE ---
{
  "name": "properties/123456789",
  "createTime": "2026-01-29T10:00:00Z",
  "updateTime": "2026-01-29T10:00:00Z",
  "parent": "accounts/987654321",
  "displayName": "My Client Website",
  "timeZone": "America/Los_Angeles",
  "currencyCode": "USD",
  "serviceLevel": "GOOGLE_ANALYTICS_STANDARD"
}
--- END RESPONSE ---
```

## Example: Create Web Data Stream

**Input:**
- endpoint: `properties/123456789/dataStreams`
- method: `POST`
- body:
```json
{
  "type": "WEB_DATA_STREAM",
  "webStreamData": {
    "defaultUri": "https://example.com"
  },
  "displayName": "Example Website - Web"
}
```

**Return:**
```
GA4_ADMIN_API_RESPONSE
======================
Endpoint: properties/123456789/dataStreams
Method: POST
Status: SUCCESS

--- RESPONSE ---
{
  "name": "properties/123456789/dataStreams/9876543210",
  "type": "WEB_DATA_STREAM",
  "displayName": "Example Website - Web",
  "createTime": "2026-01-29T10:05:00Z",
  "updateTime": "2026-01-29T10:05:00Z",
  "webStreamData": {
    "measurementId": "G-REAL123456",
    "firebaseAppId": "",
    "defaultUri": "https://example.com"
  }
}
--- END RESPONSE ---
```

**Key extraction:**
```bash
MEASUREMENT_ID=$(echo "$RESPONSE" | jq -r '.webStreamData.measurementId')
# Returns: G-REAL123456
```

## Security Notes

- NEVER log or output the access token or refresh token
- NEVER include credentials in deliverables or logs
- Access tokens are short-lived (1 hour) for security
- If token refresh fails repeatedly, credentials may be revoked
- Audit all write operations (POST, PATCH, DELETE)

## Notes

- GA4 Admin API v1beta is the current version
- The API revision reference for the served docs is `https://developers.google.com/analytics/devguides/config/admin/v1` (GA4 Admin API v1beta REST reference), used by the web-search step when the revision must be established
- Rate limits: 120 requests per minute per project
- Property creation requires `analytics.edit` scope
- Data streams are created under properties, not accounts
- The `measurementId` is returned when creating a web data stream
