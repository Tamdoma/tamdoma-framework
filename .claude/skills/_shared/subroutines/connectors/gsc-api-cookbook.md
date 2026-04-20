---
name: connectors/gsc-api-cookbook
type: reference
version: "1.0.0"
description: |
  Common endpoints and usage examples for the GSC API connector.
  Reference material - see gsc-api.md for the connector contract.
---

# GSC API Cookbook

Reference for common GSC API operations. See `gsc-api.md` for the connector contract.

## Common Endpoints

### Sites (v3)

| Operation | Endpoint | Method | Description |
|-----------|----------|--------|-------------|
| List sites | `sites` | GET | List all verified sites |
| Get site | `sites/{siteUrl}` | GET | Get site verification status |
| Add site | `sites/{siteUrl}` | PUT | Add site to Search Console |
| Delete site | `sites/{siteUrl}` | DELETE | Remove site from Search Console |

### Sitemaps (v3)

| Operation | Endpoint | Method | Description |
|-----------|----------|--------|-------------|
| List sitemaps | `sites/{siteUrl}/sitemaps` | GET | List all sitemaps for site |
| Get sitemap | `sites/{siteUrl}/sitemaps/{feedpath}` | GET | Get sitemap details |
| Submit sitemap | `sites/{siteUrl}/sitemaps/{feedpath}` | PUT | Submit sitemap for indexing |
| Delete sitemap | `sites/{siteUrl}/sitemaps/{feedpath}` | DELETE | Delete sitemap |

### Search Analytics (v3)

| Operation | Endpoint | Method | Description |
|-----------|----------|--------|-------------|
| Query analytics | `sites/{siteUrl}/searchAnalytics/query` | POST | Query search performance data |

### URL Inspection (inspection)

| Operation | Endpoint | Method | api_version | Description |
|-----------|----------|--------|-------------|-------------|
| Inspect URL | `urlInspection/index:inspect` | POST | inspection | Get index status for URL |

**Note:** `{siteUrl}` must be URL-encoded. See `gsc-api.md` URL Encoding section.

---

## Example: List Verified Sites

**Input:**
- endpoint: `sites`
- method: `GET`

**Step 2 (token refresh):**
```bash
curl -s -X POST "https://oauth2.googleapis.com/token" \
  -d "client_id=$GOOGLE_OAUTH_CLIENT_ID" \
  -d "client_secret=$GOOGLE_OAUTH_CLIENT_SECRET" \
  -d "refresh_token=$GOOGLE_OAUTH_REFRESH_TOKEN" \
  -d "grant_type=refresh_token"
```

**Step 4 (API call):**
```bash
curl -s -H "Authorization: Bearer $ACCESS_TOKEN" \
  "https://www.googleapis.com/webmasters/v3/sites"
```

**Return:**
```
GSC_API_RESPONSE
================
Endpoint: sites
Method: GET
API Version: v3
Status: SUCCESS

--- RESPONSE ---
{
  "siteEntry": [
    {
      "siteUrl": "https://example.com/",
      "permissionLevel": "siteOwner"
    },
    {
      "siteUrl": "sc-domain:example.com",
      "permissionLevel": "siteOwner"
    }
  ]
}
--- END RESPONSE ---
```

---

## Example: Query Search Analytics

**Input:**
- endpoint: `sites/https%3A%2F%2Fexample.com%2F/searchAnalytics/query`
- method: `POST`
- body:
```json
{
  "startDate": "2026-01-01",
  "endDate": "2026-01-31",
  "dimensions": ["query", "page"],
  "rowLimit": 10
}
```

**Step 4 (API call):**
```bash
curl -s -X POST \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"startDate": "2026-01-01", "endDate": "2026-01-31", "dimensions": ["query", "page"], "rowLimit": 10}' \
  "https://www.googleapis.com/webmasters/v3/sites/https%3A%2F%2Fexample.com%2F/searchAnalytics/query"
```

**Return:**
```
GSC_API_RESPONSE
================
Endpoint: sites/https%3A%2F%2Fexample.com%2F/searchAnalytics/query
Method: POST
API Version: v3
Status: SUCCESS

--- RESPONSE ---
{
  "rows": [
    {
      "keys": ["example keyword", "https://example.com/page"],
      "clicks": 150,
      "impressions": 3000,
      "ctr": 0.05,
      "position": 4.2
    }
  ],
  "responseAggregationType": "byPage"
}
--- END RESPONSE ---
```

---

## Example: URL Inspection

**Input:**
- endpoint: `urlInspection/index:inspect`
- method: `POST`
- api_version: `inspection`
- body:
```json
{
  "inspectionUrl": "https://example.com/page",
  "siteUrl": "https://example.com/"
}
```

**Step 4 (API call):**
```bash
curl -s -X POST \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"inspectionUrl": "https://example.com/page", "siteUrl": "https://example.com/"}' \
  "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"
```

**Return:**
```
GSC_API_RESPONSE
================
Endpoint: urlInspection/index:inspect
Method: POST
API Version: inspection
Status: SUCCESS

--- RESPONSE ---
{
  "inspectionResult": {
    "inspectionResultLink": "https://search.google.com/search-console/inspect?...",
    "indexStatusResult": {
      "verdict": "PASS",
      "coverageState": "Submitted and indexed",
      "robotsTxtState": "ALLOWED",
      "indexingState": "INDEXING_ALLOWED",
      "lastCrawlTime": "2026-01-30T10:00:00Z",
      "pageFetchState": "SUCCESSFUL",
      "googleCanonical": "https://example.com/page",
      "userCanonical": "https://example.com/page"
    },
    "mobileUsabilityResult": {
      "verdict": "PASS"
    }
  }
}
--- END RESPONSE ---
```

**Key extraction:**
```bash
INDEX_STATUS=$(echo "$RESPONSE" | jq -r '.inspectionResult.indexStatusResult.verdict')
# Returns: PASS

COVERAGE_STATE=$(echo "$RESPONSE" | jq -r '.inspectionResult.indexStatusResult.coverageState')
# Returns: Submitted and indexed
```

---

## Example: List Sitemaps

**Input:**
- endpoint: `sites/https%3A%2F%2Fexample.com%2F/sitemaps`
- method: `GET`

**Return:**
```
GSC_API_RESPONSE
================
Endpoint: sites/https%3A%2F%2Fexample.com%2F/sitemaps
Method: GET
API Version: v3
Status: SUCCESS

--- RESPONSE ---
{
  "sitemap": [
    {
      "path": "https://example.com/sitemap.xml",
      "lastSubmitted": "2026-01-15T10:00:00.000Z",
      "isPending": false,
      "isSitemapsIndex": false,
      "type": "sitemap",
      "lastDownloaded": "2026-01-30T08:00:00.000Z",
      "warnings": "0",
      "errors": "0",
      "contents": [
        {
          "type": "web",
          "submitted": "100",
          "indexed": "95"
        }
      ]
    }
  ]
}
--- END RESPONSE ---
```

---

## Example: Submit Sitemap

**Input:**
- endpoint: `sites/https%3A%2F%2Fexample.com%2F/sitemaps/https%3A%2F%2Fexample.com%2Fsitemap.xml`
- method: `PUT`

**Note:** The sitemap feedpath must also be URL-encoded.

**Return:**
```
GSC_API_RESPONSE
================
Endpoint: sites/https%3A%2F%2Fexample.com%2F/sitemaps/https%3A%2F%2Fexample.com%2Fsitemap.xml
Method: PUT
API Version: v3
Status: SUCCESS

--- RESPONSE ---
{}
--- END RESPONSE ---
```

**Note:** Successful sitemap submission returns an empty response.

---

## Example: Non-Blocking Site Check

Use `halt_on_error: false` for optional checks where 403/404 is expected.

**Input:**
- endpoint: `sites/https%3A%2F%2Fexample.com%2F`
- method: `GET`
- halt_on_error: `false`

**Success response:**
```
GSC_API_RESPONSE
================
Endpoint: sites/https%3A%2F%2Fexample.com%2F
Method: GET
API Version: v3
Status: SUCCESS

--- RESPONSE ---
{
  "siteUrl": "https://example.com/",
  "permissionLevel": "siteOwner"
}
--- END RESPONSE ---
```

**Error response (403 - not verified):**
```
GSC_API_RESPONSE
================
Endpoint: sites/https%3A%2F%2Fexample.com%2F
Method: GET
API Version: v3
Status: ERROR
HTTP_Code: 403

--- RESPONSE ---
{
  "error": {
    "code": 403,
    "message": "User does not have sufficient permission for site 'https://example.com/'.",
    "status": "PERMISSION_DENIED"
  }
}
--- END RESPONSE ---
```

**Caller handling:**
```markdown
IF response.Status == "ERROR":
  IF response.HTTP_Code == 403:
    site_verified = false
    Log: "GSC: Site not verified or no access"
  ELSE IF response.HTTP_Code == 404:
    site_verified = false
    Log: "GSC: Site not found"
ELSE:
  site_verified = true
  permission_level = response.permissionLevel
```
