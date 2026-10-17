---
name: api/check-credentials
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Checks API credentials and applies the operator's per-run analytics
  apply/decline election from the preflight handoff.
  Validates OAuth variables and the public target IDs in integrations config.
inputs:
  required:
    - key: mode
      type: string
      description: "Execution mode from load-handoff ('plan' or 'apply')"
    - key: analytics_election
      type: enum
      values: [apply, decline]
      description: "Operator election collected by the orchestrator before dispatch; authority for this run only"
  optional:
    - key: deliverable_dir
      type: path
      description: "Where to write the apply/decline branch artifact (apply mode)"
outputs:
  - key: api_mode
    type: string
    description: "Whether API calls are enabled ('enabled' or 'disabled')"
  - key: decision
    type: string
    description: "Recorded branch decision in apply mode ('apply-elected' or 'declined')"
  - key: plan_only_continue
    type: boolean
    description: "True when the operator declined and the build ships un-configured"
  - key: branch_artifact_path
    type: path
    description: "Path to the always-written analytics-apply-branch.json (apply mode)"
  - key: oauth.present
    type: boolean
    description: "Whether OAuth credentials were found"
  - key: integrations.present
    type: boolean
    description: "Whether integrations config was found"
  - key: integrations.gtm_container_public_id
    type: string
    description: "Existing GTM container public ID (GTM-XXXX) to configure"
  - key: integrations.ga4_measurement_id
    type: string
    description: "Existing GA4 measurement ID (G-XXXX)"
  - key: integrations.ga4_property_id
    type: string
    description: "Existing GA4 property ID needed to resolve the data stream"
  - key: gsc.configured
    type: boolean
    description: "Whether GSC site URL is configured (optional)"
  - key: gsc.site_url
    type: string
    description: "URL-encoded GSC site URL"
---

# Check Credentials

## Purpose

Validates the operator's apply/decline election for this run and checks that
the outside inputs that election needs exist, before any step's real change.
The election travels in the handoff; this subroutine never asks, never reads a
stored election, and never elects apply because credentials exist.

## When to Use

- After analyzing requirements
- Before any API calls
- To determine if `api_mode` should be "enabled" or "disabled"

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `mode` | From load-handoff | "plan" or "apply" |
| `analytics_election` | Handoff | "apply" or "decline"; the operator's answer for this run |

## Process

### Step 1: Check OAuth Environment Variables

```bash
# Check for required OAuth credentials. An empty value counts as missing.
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

  # Public target IDs (non-secret), collected at info-gathering.
  gtm_container_public_id = integrations.gtm?.container_public_id      # GTM-XXXX
  ga4_measurement_id      = integrations.ga4?.measurement_id           # G-XXXX
  ga4_property_id         = integrations.ga4?.property_id

  # Apply needs BOTH the container public ID and the GA4 property_id:
  # api/resolve-target HALTs (TARGET_NOT_FOUND) without ga4.property_id, so
  # readiness must require it here instead of letting resolve-target discover
  # the omission after apply is elected.
  missing_integrations = []
  IF gtm_container_public_id is empty: missing_integrations.push("gtm.container_public_id")
  IF ga4_property_id is empty: missing_integrations.push("ga4.property_id")
  integrations_present = (missing_integrations is empty)
  IF integrations_present:
    Log: "Integrations config: FOUND"
    Log: "GTM Container: {gtm_container_public_id}"
    Log: "GA4 Property: {ga4_property_id} (measurement {ga4_measurement_id OR 'resolve from stream'})"
  ELSE:
    Log: "Integrations config: INCOMPLETE (missing {missing_integrations.join(', ')})"
ELSE:
  integrations_present = false
  missing_integrations = ["gtm.container_public_id", "ga4.property_id"]
  Log: "Integrations config: NOT FOUND at {integrations_path}"
```

**Non-secret only.** Container public IDs and measurement IDs are non-secret
configuration. OAuth secret VALUES never appear in this file; they are
env-only and detection-only (see Step 1 and the `***`-masking in Step 5).
Never write a solicited OAuth value back into this file or any artifact.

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
    Log: "Reason: integrations config missing {missing_integrations.join(', ')}"
```

`api_mode` reports capability only. It never elects apply on its own; the
handoff election is the only apply/decline authority.

### Step 4: Apply the Operator Election

The orchestrator collects the apply/decline answer before dispatch and passes
it as `analytics_election` in the handoff. A stored business-file election has
no effect here, and this subroutine never asks the operator itself.

```
IF mode == "plan":
  decision = "n/a"
  plan_only_continue = false
  Log: "Mode is 'plan' - API calls will be skipped"
  SKIP to Step 5 (no branch artifact in plan mode)

# mode == "apply" below
IF analytics_election is missing or empty:
  HALT: MISSING_ELECTION: analytics-apply-preflight requires the operator's
  analytics_election handoff input ("apply" or "decline"); a change of mind is
  a new election and a new preflight.

IF analytics_election is not "apply" AND is not "decline":
  HALT: INVALID_ELECTION: analytics_election must be "apply" or "decline",
  got "{analytics_election}".

IF analytics_election == "apply":
  missing = []
  IF !oauth_present: missing.push(the missing GOOGLE_OAUTH_* var NAMES from Step 1)
  IF !integrations_present: missing.push(...missing_integrations)   # e.g. gtm.container_public_id, ga4.property_id
  IF missing is not empty:
    HALT: MISSING_CREDENTIALS: Apply elected but {missing.join(', ')} not configured. Add them (OAuth values stay env-only) and re-run analytics-apply-preflight, or re-run and elect decline to ship un-configured.
  decision = "apply-elected"
  plan_only_continue = false
  Log: "Apply elected (operator election; credentials present)"

# analytics_election == "decline"
ELSE:
  decision = "declined"
  plan_only_continue = true
  Log: "Operator declined: shipping un-configured. Re-run analytics-apply-preflight after configuring credentials to apply later."
```

A decline records unconditionally: it makes no Google call even when
credentials exist and never halts on missing credentials or IDs. The build's
`MISSING_ANALYTICS_ID` and the declined import's `MISSING_IMPORT_INPUT` own
missing-ID failures later in the run.

### Step 4b: Write the Branch Artifact (Apply Mode)

Always write the branch artifact in apply mode, on BOTH the apply-elected and
declined branches. It is the gate's source of truth and must exist even when
`outputs.json` does not (declined/plan-only runs never produce `outputs.json`).

```
IF mode == "apply":
  branch_artifact_path = "{deliverable_dir}/analytics-apply-branch.json"
  Write(branch_artifact_path):
  {
    "$schema": "analytics-apply-branch-v1",
    "decision": decision,                 # "apply-elected" | "declined"
    "mode": "apply",
    "api_mode": api_mode,                  # "enabled" | "disabled"
    "oauth_present": oauth_present,
    "integrations_present": integrations_present,
    "missing_env": [missing GOOGLE_OAUTH_* var NAMES only, never values],
    "missing_integrations": missing_integrations,   # public-ID field NAMES missing (gtm.container_public_id, ga4.property_id)
    "existing_targets": {
      "gtm_container_public_id": gtm_container_public_id OR null,
      "ga4_measurement_id": ga4_measurement_id OR null,
      "ga4_property_id": ga4_property_id OR null
    },
    "plan_only_continue": plan_only_continue
  }
  Log: "Branch artifact written: {branch_artifact_path} (decision={decision})"
```

Never place an OAuth secret value in this artifact. `missing_env` carries
variable NAMES only.

### Step 5: Return Credentials Status

```
CREDENTIALS_CHECK
=================
API Mode: {api_mode}
Execution Mode: {mode}
Decision: {decision}
OAuth: {oauth_present ? "configured" : "missing"}
Integrations: {integrations_present ? "configured" : "missing"}
GSC: {gsc_configured ? "configured" : "not configured (optional)"}

--- CREDENTIALS ---
api_mode: {api_mode}
decision: {decision}
plan_only_continue: {plan_only_continue}
branch_artifact_path: {branch_artifact_path OR "(plan mode - not written)"}
oauth:
  present: {oauth_present}
  client_id: {oauth_present ? "***" : "MISSING"}
  client_secret: {oauth_present ? "***" : "MISSING"}
  refresh_token: {oauth_present ? "***" : "MISSING"}
integrations:
  present: {integrations_present}
  gtm_container_public_id: {gtm_container_public_id OR "MISSING"}
  ga4_measurement_id: {ga4_measurement_id OR "MISSING"}
  ga4_property_id: {ga4_property_id OR "MISSING"}
gsc:
  configured: {gsc_configured}
  site_url: {gsc_site_url OR "NOT CONFIGURED"}
--- END CREDENTIALS ---
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `api_mode` | enum | "enabled" or "disabled" |
| `decision` | enum | "apply-elected", "declined", or "n/a" (plan mode) |
| `plan_only_continue` | boolean | True when declined and the build ships un-configured |
| `branch_artifact_path` | path | Path to `analytics-apply-branch.json` (apply mode) |
| `oauth.present` | boolean | OAuth credentials found |
| `integrations.present` | boolean | Integrations config carries both required public IDs |
| `integrations.gtm_container_public_id` | string | Existing GTM container public ID |
| `integrations.ga4_measurement_id` | string | Existing GA4 measurement ID |
| `integrations.ga4_property_id` | string | Existing GA4 property ID |
| `gsc.configured` | boolean | GSC site URL configured (optional) |
| `gsc.site_url` | string | URL-encoded GSC site URL |

## Integrations Config Format

Expected format at `/.spec/shared/business/integrations/google-analytics.yaml`.
All fields here are **non-secret**. OAuth secret values are env-only and never
written to this file.

```yaml
gtm:
  container_public_id: "GTM-XXXXXXX"   # Existing container (left unpublished at intake)

ga4:
  measurement_id: "G-XXXXXXXXXX"       # Existing web stream
  property_id: "123456789"             # Existing property

# Optional
gsc:
  default_site_url: "https://example.com/"
default_timezone: "America/Los_Angeles"
default_currency: "USD"
```

`gtm.container_public_id` and `ga4.property_id` are required for apply;
`ga4.measurement_id` resolves the stream (or the first stream when absent).
Info-gathering writes all three before the build.

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_ELECTION` | `analytics_election` absent or empty | `HALT: MISSING_ELECTION: ...` |
| `INVALID_ELECTION` | `analytics_election` not apply/decline | `HALT: INVALID_ELECTION: ...` |
| `MISSING_CREDENTIALS` | apply elected + creds/IDs missing | `HALT: MISSING_CREDENTIALS: Apply elected but [names] not configured...` |

A declined run does **not** halt: it records `decision: declined` and ships
un-configured. Re-running preflight after configuring credentials applies later.

## Downstream Effects

- `decision: apply-elected` → Proceed to target resolution, configure, publish, and write `outputs.json`
- `decision: declined` → Skip API calls; build ships un-configured; the branch artifact records the deliberate decision and the apply-output gate passes
- `api_mode: disabled` (plan) → Skip API calls; build phase resolves the public analytics ID into the committed sink

## Validation

- [ ] OAuth environment variables checked (env-only, never solicited into artifacts; empty counts as missing)
- [ ] Integrations config file checked (public IDs only)
- [ ] api_mode determined correctly
- [ ] Handoff election applied; no question asked, no stored election read
- [ ] Branch artifact written in apply mode (both branches)
- [ ] No OAuth secret value written to any artifact
