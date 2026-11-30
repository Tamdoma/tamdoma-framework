---
name: connectors/setup/google-oauth
type: documentation
version: "2.0.0"
description: |
  Setup guide for the Google OAuth 2.0 credentials the analytics API path
  (GTM, GA4 Admin) and the GSC connector use.
---

# Google OAuth Setup Guide

The analytics API path is the blueprint default. The operator supplies three
values in the project-root `.env`, once per Google account. The same three
values work for every project whose GTM containers and GA4 properties that
Google account can reach.

```bash
# .env (project root, gitignored; Bun loads it, shell commands do not)
GOOGLE_OAUTH_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=your-client-secret
GOOGLE_OAUTH_REFRESH_TOKEN=your-refresh-token
```

The analytics path reads them only through Bun, via
`.claude/skills/_shared/libraries/google-api` (token refresh, Tag Manager
pacing, retries). Never put them in a shell profile, a log, or a business
record. `connectors/gsc-api` still reads them as shell variables with curl, so
it does not see the `.env` values yet.

## Required Scopes

| Scope | Used for |
|-------|----------|
| `https://www.googleapis.com/auth/tagmanager.edit.containers` | Workspaces, variables, triggers, tags, built-in variables |
| `https://www.googleapis.com/auth/tagmanager.edit.containerversions` | Creating a container version from the workspace |
| `https://www.googleapis.com/auth/tagmanager.publish` | Publishing the version |
| `https://www.googleapis.com/auth/analytics.edit` | GA4 web streams and key events |
| `https://www.googleapis.com/auth/webmasters` | Search Console (`connectors/gsc-api`) |

## Step 1: Google Cloud Project and APIs

1. In [Google Cloud Console](https://console.cloud.google.com/), create or pick a project.
2. APIs & Services > Library: enable **Tag Manager API**, **Google Analytics Admin API** and **Google Search Console API**.

## Step 2: OAuth Consent Screen

1. APIs & Services > OAuth consent screen (Google Auth Platform > Branding / Audience).
2. Audience: **Internal** when the Google account belongs to a Google Workspace organization.
   Otherwise **External**, then **Publish app** to put it **In production**.
   An External app left in **Testing** issues refresh tokens that expire after 7 days.
3. Data Access: add the five scopes above.

## Step 3: OAuth Client

1. APIs & Services > Credentials > Create Credentials > OAuth client ID.
2. Application type: **Web application**.
3. Authorized redirect URIs: `https://developers.google.com/oauthplayground`.
4. Create, then copy the Client ID and Client Secret into `.env`.

## Step 4: Refresh Token

1. Open the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground).
2. Gear icon: check **Use your own OAuth credentials**, enter the Client ID and Secret.
3. Step 1: paste the five scopes (space-separated), **Authorize APIs**, sign in with the Google account that has the access below.
   "Google hasn't verified this app" is expected for your own client: **Advanced > Go to <app name>**.
4. Step 2: after sign-in the panel can stay closed; click its heading to open it. Click
   **Exchange authorization code for tokens**. The code works once, within minutes;
   `invalid_grant` here means authorize again.
5. In the response, check that `"scope"` lists all five scopes, then copy only the
   `"refresh_token"` value (it starts with `1//`) into `.env`.

Paste the values straight into `.env`. Never paste or screenshot the client secret or the
Playground response into a chat, ticket or log. If one was exposed: on the OAuth client
**Add secret**, then disable the old one; remove the app's access at
https://myaccount.google.com/permissions (this revokes the refresh token); redo Step 4
with the new secret.

## Step 5: Access for That Google Account

- Tag Manager: the container (Admin > User Management) with **Publish** permission.
- GA4: the property (Admin > Property access management) with **Editor** role.
- Search Console: the site property, when GSC is used.

## Step 6: Target IDs

Info-gathering writes the public, non-secret target IDs to
`/.spec/shared/business/integrations/google-analytics.yaml`:

```yaml
gtm:
  container_public_id: "GTM-XXXXXXX"
  # Optional: a workspace that needs its own container (for example a
  # landing-pages site on its own subdomain). The API apply replaces every
  # resource it created in its target container, so two workspaces must
  # never share one. A workspace entry wins over container_public_id.
  workspace_containers:
    landing-pages: "GTM-YYYYYYY"
ga4:
  measurement_id: "G-XXXXXXXXXX"
  property_id: "987654321"
# Required on the advertising-landing-page blueprint, exactly one method.
# ga4_import: the GA4 key events are imported into Google Ads through the
# property's Google Ads link for customer_id (10 digits, dashes optional);
# the privacy-context record must say advertising: on. native_tags: signed
# Google Ads conversion tags are built in the GTM container from
# conversion_id (the full conversion ID in the form AW-<digits>) and the two
# labels generate_lead and phone_call copied from the Google Ads account;
# labels replace the customer_id key, the privacy-context record must say
# advertising: on, and the container must be gtm. none: no Google Ads
# conversions; source names the operator decision. Every method requires
# source. Other ad platforms are unsupported.
google_ads:
  method: ga4_import   # ga4_import | native_tags | none
  customer_id: "123-456-7890"
  # method native_tags instead:
  #   conversion_id: "AW-123456789"
  #   labels: {generate_lead: "<label>", phone_call: "<label>"}
  source: "operator <name> YYYY-MM-DD"
gsc:
  default_site_url: "https://example.com/"
```

## Verification

`analytics-apply-preflight` runs the read-only check below. It signs in, finds
the container and the web stream, checks the refresh token carries the four
GTM and GA4 scopes, and changes nothing. Read access does not prove Publish
permission on the container or Editor on the property; a missing permission
shows as a 403 during the apply run:

```bash
bun .claude/skills/arch-create-analytics-config/scripts/check-google-access.ts \
  --gtm-container GTM-XXXXXXX --ga4-property 987654321 --ga4-measurement G-XXXXXXXXXX
```

## Quotas

Tag Manager allows 0.25 requests per second per Cloud project (about 15 a
minute) and reports the limit as HTTP 403. The shared library spaces Tag
Manager calls 4.2 seconds apart and retries rate-limit, server and connection
errors. One
apply run makes roughly 20-40 Tag Manager calls. The APIs have no charge.

## Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| `redirect_uri_mismatch` on **Authorize APIs** | The client lacks the Playground redirect URI | Step 3.3, save, wait a minute, retry |
| `OAUTH_REFRESH_FAILED ... invalid_client` | Wrong client ID or secret | Copy both again from Credentials |
| `OAUTH_REFRESH_FAILED ... invalid_grant` | Refresh token expired or revoked (Testing apps expire after 7 days) | Publish the app or use Internal, then redo Step 4 |
| `GOOGLE_API_ERROR ... status=403` (not a rate reason) | Missing scope or missing access | Redo Step 4 with all five scopes, check Step 5 |
| `SCOPE_MISSING` | The refresh token was minted without a needed scope | Redo Step 4 with all five scopes |
| `GOOGLE_API_ERROR ... workspace` limit (HTTP 400 on workspace create) | A free container already has 3 workspaces | Publish or delete one workspace in Tag Manager, then rerun |
| `WORKSPACE_SYNC_FAILED` | The `Tamdoma apply` workspace left by a failed run conflicts with the latest version | Delete that workspace in Tag Manager, then rerun |
| `UNPUBLISHED_VERSION_AHEAD` | Someone saved a container version newer than live that holds other resources; a new workspace would publish it | Publish it, or in Tag Manager Versions use Set as Latest Version on the live version, then rerun |
| `DUPLICATE_GOOGLE_TAG` | The container already has its own active GA4 destination tag, Google tag or legacy GA4 Configuration tag for the measurement ID | Remove or pause it in Tag Manager (or decline the API path), then rerun |
| `DUPLICATE_GOOGLE_TAG` naming `AW-<digits>` | `native_tags`: a foreign unpaused config tag (`dest_aw`/`googtag`) for the record's AW ID, or a foreign unpaused conversion tag (`awct`) with the same conversion ID and label, already exists | Remove it in Tag Manager, then rerun |
| `ADS_IMPORT_MISMATCH` | `native_tags`: the import file's Ads tags disagree with the record (missing or duplicate `dest_aw`/`gclidw`, wrong AW ID or digits, wrong label, wrong trigger, extra parameter key) | Rebuild the import through the documented steps or fix the record, then rerun |
| `ADS_IMPORT_MISMATCH` | `ga4_import` or `none` with `dest_aw`, `awct`, or `gclidw` still in the import file | Rebuild the import from the current record so it contains no Ads tags, then rerun |
| `ADS_EVENT_MISSING` | `native_tags`: a label's event has no goal/`gaawe` tag (a landing page without a phone link cannot use native) | Make conversion.md carry goals for both `generate_lead` and `phone_call`, then rerun planning |
| `TARGET_NOT_FOUND` | The account cannot see the container | Step 5, or fix `gtm.container_public_id` (or the workspace entry under `gtm.workspace_containers`) |
| `STREAM_NOT_FOUND` | No web stream with that measurement ID | Fix `ga4.measurement_id` or `ga4.property_id` |
| `ADS_LINK_MISSING` | `google_ads.method` is `ga4_import` but the GA4 property has no Google Ads link for `google_ads.customer_id` | GA4 Admin > Product links > Google Ads links: link that account (or fix `customer_id`), then rerun |

## See Also

- `.claude/skills/_shared/libraries/google-api/index.ts` - shared Google API client
- `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` - GTM and GA4 apply run
- `connectors/gsc-api.md` - GSC API connector
- `connectors/_principles.md` - Connector design principles
