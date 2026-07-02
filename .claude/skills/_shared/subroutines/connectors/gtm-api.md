---
name: connectors/gtm-api
type: shared
version: "1.1.0"
description: |
  Makes authenticated calls to Google Tag Manager API.
  Handles OAuth 2.0 token refresh and API requests.
  Supports container creation, tag/trigger management, and publishing.
---

# GTM API Connector

## Purpose

Makes authenticated calls to the Google Tag Manager API. Handles OAuth 2.0 token refresh automatically before each request. Skills invoke this subroutine when they need to read from or write to GTM containers.

## Prerequisites

The following environment variables MUST be configured:

| Variable | Description |
|----------|-------------|
| `GOOGLE_OAUTH_CLIENT_ID` | OAuth 2.0 client ID from Google Cloud Console |
| `GOOGLE_OAUTH_CLIENT_SECRET` | OAuth 2.0 client secret |
| `GOOGLE_OAUTH_REFRESH_TOKEN` | Refresh token from initial OAuth flow |

**Note:** Uses shared Google OAuth credentials (same as GA4 Admin and GSC APIs).

**Required OAuth Scopes:**
- `https://www.googleapis.com/auth/tagmanager.edit.containers` (create/modify containers)
- `https://www.googleapis.com/auth/tagmanager.publish` (publish containers)

**Setup (one-time, manual):**
1. Create Google Cloud Project
2. Enable Tag Manager API
3. Create OAuth 2.0 credentials (Desktop app type)
4. Complete OAuth flow to get refresh token
5. Store credentials in environment variables

See `/.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md` for detailed setup instructions.

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| `endpoint` | Yes | API path after `/tagmanager/v2/` |
| `method` | No | HTTP method: GET, POST, PUT, DELETE (default: GET) |
| `body` | No | JSON body for POST/PUT requests |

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

### Step 3: Call GTM API

Make the authenticated API call.

**GET request:**
```bash
HTTP_CODE=$(curl -sS -o /tmp/gtm_response.json -w "%{http_code}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  "https://tagmanager.googleapis.com/tagmanager/v2/${endpoint}")

RESPONSE=$(cat /tmp/gtm_response.json)

if [ "$HTTP_CODE" -ge 400 ]; then
  echo "HALT: API returned HTTP $HTTP_CODE"
  echo "$RESPONSE"
  exit 1
fi
```

**POST/PUT request:**
```bash
HTTP_CODE=$(curl -sS -o /tmp/gtm_response.json -w "%{http_code}" \
  -X ${method} \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d "${body}" \
  "https://tagmanager.googleapis.com/tagmanager/v2/${endpoint}")

RESPONSE=$(cat /tmp/gtm_response.json)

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
GTM_API_RESPONSE
================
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
| API 403 Forbidden | `HALT: FORBIDDEN: Insufficient permissions` |
| API 404 Not Found | `HALT: NOT_FOUND: ${endpoint}` |
| API 429 Rate Limited | `HALT: RATE_LIMITED: Retry after delay` |
| Network failure | `HALT: NETWORK_ERROR: Unable to reach GTM API` |

## Usage from Skills

Skills invoke this subroutine for GTM operations:

```markdown
### Step N: List GTM Containers

Invoke subroutine: connectors/gtm-api
- endpoint: accounts/{accountId}/containers
- method: GET

Parse response to get container list.
```

**Invocation pattern:**
```markdown
Invoke subroutine: connectors/gtm-api
- endpoint: accounts/123456/containers/789/workspaces/1/tags
- method: GET
```

## Common Endpoints

| Operation | Endpoint | Method | Description |
|-----------|----------|--------|-------------|
| List accounts | `accounts` | GET | List all GTM accounts |
| **Create container** | `accounts/{accountId}/containers` | POST | Create new container |
| **Lookup container** | `accounts/containers:lookup?tagId={GTM-XXXX}` | GET | Resolve an existing container by its public ID (configure-existing) |
| List containers | `accounts/{accountId}/containers` | GET | List containers in account (fallback: filter by `publicId`) |
| Get container | `accounts/{accountId}/containers/{containerId}` | GET | Get container details |
| **List version headers** | `{container.path}/version_headers` | GET | List container versions / live publish state (idempotency guard) |
| List tags | `{container.path}/workspaces/{workspaceId}/tags` | GET | List tags in workspace |
| Create tag | `{container.path}/workspaces/{workspaceId}/tags` | POST | Create new tag |
| List triggers | `{container.path}/workspaces/{workspaceId}/triggers` | GET | List triggers |
| Create trigger | `{container.path}/workspaces/{workspaceId}/triggers` | POST | Create new trigger |
| List variables | `{container.path}/workspaces/{workspaceId}/variables` | GET | List variables |
| **Create version** | `{container.path}/workspaces/{workspaceId}:create_version` | POST | Create container version |
| **Publish version** | `{container.path}/versions/{versionId}:publish` | POST | Publish container version |

**Note:** `{container.path}` is returned when creating/getting a container (e.g., `accounts/123/containers/456`).

## Example: List All Containers

**Input:**
- endpoint: `accounts`
- method: `GET`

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
curl -s -H "Authorization: Bearer $ACCESS_TOKEN" \
  "https://tagmanager.googleapis.com/tagmanager/v2/accounts"
```

**Return:**
```
GTM_API_RESPONSE
================
Endpoint: accounts
Method: GET
Status: SUCCESS

--- RESPONSE ---
{
  "account": [
    {
      "accountId": "123456",
      "name": "My GTM Account",
      ...
    }
  ]
}
--- END RESPONSE ---
```

## Example: Create GTM Container

**Input:**
- endpoint: `accounts/6001234567/containers`
- method: `POST`
- body:
```json
{
  "name": "My Client Website",
  "usageContext": ["web"]
}
```

**Step 3 (API call):**
```bash
curl -s -X POST \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "My Client Website", "usageContext": ["web"]}' \
  "https://tagmanager.googleapis.com/tagmanager/v2/accounts/6001234567/containers"
```

**Return:**
```
GTM_API_RESPONSE
================
Endpoint: accounts/6001234567/containers
Method: POST
Status: SUCCESS

--- RESPONSE ---
{
  "path": "accounts/6001234567/containers/12345678",
  "accountId": "6001234567",
  "containerId": "12345678",
  "name": "My Client Website",
  "publicId": "GTM-REAL1234",
  "usageContext": ["web"],
  "fingerprint": "1234567890",
  "tagManagerUrl": "https://tagmanager.google.com/#/container/accounts/6001234567/containers/12345678/workspaces"
}
--- END RESPONSE ---
```

**Key extraction:**
```bash
CONTAINER_ID=$(echo "$RESPONSE" | jq -r '.publicId')
# Returns: GTM-REAL1234

CONTAINER_PATH=$(echo "$RESPONSE" | jq -r '.path')
# Returns: accounts/6001234567/containers/12345678
```

## Example: Create and Publish Container Version

### Step 1: Create Version

**Input:**
- endpoint: `accounts/6001234567/containers/12345678/workspaces/1:create_version`
- method: `POST`
- body:
```json
{
  "name": "Initial Setup",
  "notes": "Created by arch-create-analytics-config"
}
```

**Return:**
```json
{
  "containerVersion": {
    "path": "accounts/6001234567/containers/12345678/versions/1",
    "accountId": "6001234567",
    "containerId": "12345678",
    "containerVersionId": "1",
    "name": "Initial Setup",
    "fingerprint": "1234567890"
  },
  "compilerError": false
}
```

**Key extraction:**
```bash
VERSION_ID=$(echo "$RESPONSE" | jq -r '.containerVersion.containerVersionId')
# Returns: 1
```

### Step 2: Publish Version

**Input:**
- endpoint: `accounts/6001234567/containers/12345678/versions/1:publish`
- method: `POST`

**Return:**
```json
{
  "containerVersion": {
    "path": "accounts/6001234567/containers/12345678/versions/1",
    "containerVersionId": "1",
    "name": "Initial Setup"
  }
}
```

## Example: Create GA4 Configuration Tag

**Input:**
- endpoint: `accounts/6001234567/containers/12345678/workspaces/1/tags`
- method: `POST`
- body:
```json
{
  "name": "GA4 Configuration",
  "type": "gaawc",
  "parameter": [
    {
      "type": "template",
      "key": "measurementId",
      "value": "G-REAL123456"
    }
  ],
  "firingTriggerId": ["2147479553"]
}
```

**Note:** `2147479553` is the built-in "All Pages" trigger ID. For custom triggers, create the trigger first and use its `triggerId`.

## Security Notes

- NEVER log or output the access token or refresh token
- NEVER include credentials in deliverables or logs
- Access tokens are short-lived (1 hour) for security
- If token refresh fails repeatedly, credentials may be revoked
- Audit all write operations (POST, PUT, DELETE)

## Notes

- GTM API v2 is the current version
- Rate limits: 25 requests/100 seconds per user
- Write operations may require workspace sync
- Container publish requires separate API call (create_version, then publish)
- New containers have workspace ID `1` by default
- The `publicId` field contains the GTM container ID
