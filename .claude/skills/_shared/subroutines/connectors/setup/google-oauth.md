---
name: connectors/setup/google-oauth
type: documentation
version: "1.0.0"
description: |
  Setup guide for Google OAuth 2.0 credentials used by GTM, GA4, and GSC API connectors.
---

# Google OAuth Setup Guide

This guide covers setting up OAuth 2.0 credentials for the Google API connectors (GTM, GA4, GSC).

## Overview

All Google API connectors share the same OAuth credentials:
- `GOOGLE_OAUTH_CLIENT_ID`
- `GOOGLE_OAUTH_CLIENT_SECRET`
- `GOOGLE_OAUTH_REFRESH_TOKEN`

One OAuth app with all required scopes is the recommended setup.

## Required Scopes by Connector

| Connector | Scope | Access |
|-----------|-------|--------|
| GTM API | `https://www.googleapis.com/auth/tagmanager.edit.containers` | Read/write containers |
| GTM API | `https://www.googleapis.com/auth/tagmanager.publish` | Publish workspaces |
| GA4 Admin API | `https://www.googleapis.com/auth/analytics.edit` | Read/write properties |
| GSC API | `https://www.googleapis.com/auth/webmasters` | Read/write Search Console |

**All scopes for full functionality:**
```
https://www.googleapis.com/auth/tagmanager.edit.containers
https://www.googleapis.com/auth/tagmanager.publish
https://www.googleapis.com/auth/analytics.edit
https://www.googleapis.com/auth/webmasters
```

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or use existing)
3. Note the project ID

## Step 2: Enable APIs

Enable the following APIs for your project:

1. **Tag Manager API**
   - Go to: APIs & Services > Library
   - Search: "Tag Manager API"
   - Click Enable

2. **Google Analytics Admin API**
   - Search: "Google Analytics Admin API"
   - Click Enable

3. **Search Console API**
   - Search: "Search Console API"
   - Click Enable

## Step 3: Configure OAuth Consent Screen

1. Go to: APIs & Services > OAuth consent screen
2. Select **External** user type (or Internal if using Google Workspace)
3. Fill required fields:
   - App name: "Tamdoma Analytics Config" (or your preferred name)
   - User support email: Your email
   - Developer contact: Your email
4. Click "Save and Continue"
5. Add scopes:
   - Click "Add or Remove Scopes"
   - Add all four scopes listed above
   - Click "Update"
6. Add test users (if External):
   - Add your Google account email
7. Save and continue to completion

## Step 4: Create OAuth Credentials

1. Go to: APIs & Services > Credentials
2. Click "Create Credentials" > "OAuth client ID"
3. Application type: **Desktop app**
4. Name: "Tamdoma CLI" (or your preferred name)
5. Click "Create"
6. **Save the Client ID and Client Secret**

```bash
# Store these securely
GOOGLE_OAUTH_CLIENT_ID="your-client-id.apps.googleusercontent.com"
GOOGLE_OAUTH_CLIENT_SECRET="your-client-secret"
```

## Step 5: Get Refresh Token

The refresh token requires completing an OAuth flow once. Use the Google OAuth Playground or a local script.

### Option A: OAuth Playground (Recommended for Testing)

1. Go to [OAuth 2.0 Playground](https://developers.google.com/oauthplayground)
2. Click gear icon (Settings):
   - Check "Use your own OAuth credentials"
   - Enter your Client ID and Client Secret
3. Step 1 - Select scopes:
   - Enter all four scopes (space-separated)
   - Click "Authorize APIs"
4. Sign in with your Google account
5. Step 2 - Exchange code for tokens:
   - Click "Exchange authorization code for tokens"
6. Copy the **Refresh Token** from the response

### Option B: Local Python Script

```python
from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = [
    'https://www.googleapis.com/auth/tagmanager.edit.containers',
    'https://www.googleapis.com/auth/tagmanager.publish',
    'https://www.googleapis.com/auth/analytics.edit',
    'https://www.googleapis.com/auth/webmasters',
]

flow = InstalledAppFlow.from_client_secrets_file('client_secrets.json', SCOPES)
credentials = flow.run_local_server(port=8080)

print(f"Refresh Token: {credentials.refresh_token}")
```

Save the refresh token:
```bash
GOOGLE_OAUTH_REFRESH_TOKEN="your-refresh-token"
```

## Step 6: Configure Environment Variables

Add to your shell profile (~/.bashrc, ~/.zshrc, or equivalent):

```bash
export GOOGLE_OAUTH_CLIENT_ID="your-client-id.apps.googleusercontent.com"
export GOOGLE_OAUTH_CLIENT_SECRET="your-client-secret"
export GOOGLE_OAUTH_REFRESH_TOKEN="your-refresh-token"
```

Or use a `.env` file (ensure it's in .gitignore):

```bash
# .env (DO NOT COMMIT)
GOOGLE_OAUTH_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=your-client-secret
GOOGLE_OAUTH_REFRESH_TOKEN=your-refresh-token
```

## Token Refresh Flow

Access tokens expire after 1 hour. Connectors automatically refresh using:

```bash
curl -s -X POST "https://oauth2.googleapis.com/token" \
  -d "client_id=$GOOGLE_OAUTH_CLIENT_ID" \
  -d "client_secret=$GOOGLE_OAUTH_CLIENT_SECRET" \
  -d "refresh_token=$GOOGLE_OAUTH_REFRESH_TOKEN" \
  -d "grant_type=refresh_token"
```

Response:
```json
{
  "access_token": "ya29...",
  "expires_in": 3599,
  "scope": "...",
  "token_type": "Bearer"
}
```

## Verification

Test your credentials:

```bash
# 1. Get access token
ACCESS_TOKEN=$(curl -s -X POST "https://oauth2.googleapis.com/token" \
  -d "client_id=$GOOGLE_OAUTH_CLIENT_ID" \
  -d "client_secret=$GOOGLE_OAUTH_CLIENT_SECRET" \
  -d "refresh_token=$GOOGLE_OAUTH_REFRESH_TOKEN" \
  -d "grant_type=refresh_token" | jq -r '.access_token')

# 2. Test GTM API
curl -s -H "Authorization: Bearer $ACCESS_TOKEN" \
  "https://tagmanager.googleapis.com/tagmanager/v2/accounts"

# 3. Test GA4 Admin API
curl -s -H "Authorization: Bearer $ACCESS_TOKEN" \
  "https://analyticsadmin.googleapis.com/v1beta/accounts"

# 4. Test GSC API
curl -s -H "Authorization: Bearer $ACCESS_TOKEN" \
  "https://www.googleapis.com/webmasters/v3/sites"
```

## Troubleshooting

| Error | Cause | Solution |
|-------|-------|----------|
| `invalid_client` | Wrong client ID/secret | Verify credentials match console |
| `invalid_grant` | Refresh token expired/revoked | Re-run OAuth flow for new token |
| `access_denied` | Missing scope | Re-authorize with all required scopes |
| `403 Forbidden` | No access to resource | Verify account has GTM/GA4/GSC access |

## Security Notes

- **Never commit credentials** to version control
- Use environment variables or secure secret management
- Refresh tokens don't expire but can be revoked
- Access tokens are short-lived (1 hour) by design
- Audit OAuth app access periodically

## Account Configuration

After OAuth setup, configure the public target IDs in `/.spec/shared/business/integrations/google-analytics.yaml` (info-gathering writes this file):

```yaml
gtm:
  container_public_id: "GTM-XXXXXXX"  # From tagmanager.google.com

ga4:
  measurement_id: "G-XXXXXXXXXX"     # From analytics.google.com
  property_id: "987654321"           # From analytics.google.com

gsc:
  default_site_url: "https://example.com/"  # Raw URL (encoded at call time)
```

## See Also

- `connectors/gtm-api.md` - GTM API connector
- `connectors/ga4-admin-api.md` - GA4 Admin API connector
- `connectors/gsc-api.md` - GSC API connector
- `connectors/_principles.md` - Connector design principles
