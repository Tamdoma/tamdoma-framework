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
  optional:
    - key: deliverable_dir
      type: path
      description: "Where to write the apply/decline branch artifact (apply mode)"
outputs:
  - key: api_mode
    type: string
    description: "Whether API calls are enabled ('enabled' or 'disabled')"
  - key: target_mode
    type: string
    description: "Resource target shape ('greenfield' creates new, 'existing' configures operator-supplied container)"
  - key: decision
    type: string
    description: "Apply election in apply mode ('apply-elected' or 'declined')"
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
  - key: integrations.gtm_parent_account
    type: string
    description: "GTM parent account ID from integrations config (greenfield create)"
  - key: integrations.ga4_parent_account
    type: string
    description: "GA4 parent account ID from integrations config (greenfield create)"
  - key: integrations.gtm_container_public_id
    type: string
    description: "Existing GTM container public ID (GTM-XXXX) for configure-existing"
  - key: integrations.ga4_measurement_id
    type: string
    description: "Existing GA4 measurement ID (G-XXXX) for configure-existing"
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

  # Greenfield create IDs (non-secret)
  gtm_parent_account = integrations.gtm?.parent_account_id
  ga4_parent_account = integrations.ga4?.parent_account_id

  # Configure-existing target IDs (non-secret). Present when the operator
  # supplied a container/property to configure instead of creating new ones.
  gtm_container_public_id = integrations.gtm?.container_public_id      # GTM-XXXX
  ga4_measurement_id      = integrations.ga4?.measurement_id           # G-XXXX
  ga4_property_id         = integrations.ga4?.property_id

  # Target shape: existing when the operator named a container/property to
  # configure; greenfield otherwise. Configure-existing does not need parent
  # accounts (resolve-target derives canonical paths from the public IDs).
  IF gtm_container_public_id is not empty OR ga4_measurement_id is not empty OR ga4_property_id is not empty:
    target_mode = "existing"
  ELSE:
    target_mode = "greenfield"

  IF target_mode == "existing":
    # Configure-existing needs BOTH the container public ID and the GA4
    # property_id: api/resolve-target HALTs (TARGET_NOT_FOUND) without
    # ga4.property_id, so readiness must require it here instead of letting
    # resolve-target discover the omission after apply is elected.
    missing_integrations = []
    IF gtm_container_public_id is empty: missing_integrations.push("gtm.container_public_id")
    IF ga4_property_id is empty: missing_integrations.push("ga4.property_id")
    integrations_present = (missing_integrations is empty)
    IF integrations_present:
      Log: "Integrations config: FOUND (configure-existing)"
      Log: "GTM Container: {gtm_container_public_id}"
      Log: "GA4 Property: {ga4_property_id} (measurement {ga4_measurement_id OR 'resolve from stream'})"
    ELSE:
      Log: "Integrations config: INCOMPLETE (configure-existing missing {missing_integrations.join(', ')})"
  ELSE:
    missing_integrations = []
    IF gtm_parent_account is empty: missing_integrations.push("gtm.parent_account_id")
    IF ga4_parent_account is empty: missing_integrations.push("ga4.parent_account_id")
    integrations_present = (missing_integrations is empty)
    IF integrations_present:
      Log: "Integrations config: FOUND (greenfield)"
      Log: "GTM Parent Account: {gtm_parent_account}"
      Log: "GA4 Parent Account: {ga4_parent_account}"
    ELSE:
      Log: "Integrations config: INCOMPLETE (greenfield missing {missing_integrations.join(', ')})"
ELSE:
  integrations_present = false
  target_mode = "greenfield"
  missing_integrations = ["gtm.parent_account_id", "ga4.parent_account_id"]
  Log: "Integrations config: NOT FOUND at {integrations_path}"
```

**Non-secret only.** Parent account IDs, container public IDs, and measurement
IDs are non-secret configuration. OAuth secret VALUES never appear in this file;
they are env-only and detection-only (see Step 1 and the `***`-masking in
Step 5). Never write a solicited OAuth value back into this file or any artifact.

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
    Log: "Reason: integrations config missing {missing_integrations.join(', ')} ({target_mode})"
```

OAuth is mandatory in both target modes. Parent account IDs are required only
for `greenfield`; `existing` resolves canonical paths from the supplied public
IDs, so it does not need parent accounts.

### Step 4: Resolve the Apply/Decline Decision

Programmatic apply is the reachable default. When credentials are present the
run elects apply automatically. When they are missing, declining is an explicit
operator decision, not a silent skip.

```
IF mode == "plan":
  decision = "n/a"
  plan_only_continue = false
  Log: "Mode is 'plan' - API calls will be skipped"
  SKIP to Step 5 (no branch artifact in plan mode)

# mode == "apply" below
IF api_mode == "enabled":
  decision = "apply-elected"
  plan_only_continue = false
  Log: "Apply elected (credentials present, target_mode={target_mode})"

ELSE:  # api_mode == "disabled"
  # Honor an explicit pre-recorded election when the operator already chose.
  recorded = integrations.analytics_apply?.decision   # "apply" | "declined" | absent

  IF recorded == "declined":
    elected = "decline"
  ELSE IF recorded == "apply":
    elected = "apply"
  ELSE:
    # Ask the operator once (mirrors decisions/clarity-decision AskUserQuestion).
    elected = AskUserQuestion(
      "Analytics credentials are not configured. Configure analytics now or ship un-configured?",
      options: [
        "apply"   -> "Configure now (requires OAuth + the missing IDs below)",
        "decline" -> "Ship un-configured now; apply later by re-running preflight"
      ]
    )

  IF elected == "apply":
    missing = []
    IF !oauth_present: missing.push(the missing GOOGLE_OAUTH_* var NAMES from Step 1)
    IF !integrations_present: missing.push(...missing_integrations)   # e.g. gtm.container_public_id, ga4.property_id (existing) or the parent accounts (greenfield)
    HALT: MISSING_CREDENTIALS: Apply elected but {missing.join(', ')} not configured. Add them (OAuth values stay env-only) and re-run analytics-apply-preflight, or re-run and choose decline to ship un-configured.

  # elected == "decline"
  decision = "declined"
  plan_only_continue = true
  Log: "Operator declined: shipping un-configured. Re-run analytics-apply-preflight after configuring credentials to apply later."
```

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
    "target_mode": target_mode,            # "greenfield" | "existing"
    "oauth_present": oauth_present,
    "integrations_present": integrations_present,
    "missing_env": [missing GOOGLE_OAUTH_* var NAMES only, never values],
    "missing_integrations": missing_integrations,   # non-secret integration field NAMES missing for target_mode
    "existing_targets": {
      "gtm_container_public_id": gtm_container_public_id OR null,
      "ga4_measurement_id": ga4_measurement_id OR null,
      "ga4_property_id": ga4_property_id OR null
    },
    "plan_only_continue": plan_only_continue
  }
  Log: "Branch artifact written: {branch_artifact_path} (decision={decision})"
```

**Never** place an OAuth secret value in this artifact. `missing_env` carries
variable NAMES only.

### Step 5: Return Credentials Status

```
CREDENTIALS_CHECK
=================
API Mode: {api_mode}
Execution Mode: {mode}
Target Mode: {target_mode}
Decision: {decision}
OAuth: {oauth_present ? "configured" : "missing"}
Integrations: {integrations_present ? "configured" : "missing"}
GSC: {gsc_configured ? "configured" : "not configured (optional)"}

--- CREDENTIALS ---
api_mode: {api_mode}
target_mode: {target_mode}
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
  gtm_parent_account: {gtm_parent_account OR "MISSING"}
  ga4_parent_account: {ga4_parent_account OR "MISSING"}
  gtm_container_public_id: {gtm_container_public_id OR "NONE (greenfield)"}
  ga4_measurement_id: {ga4_measurement_id OR "NONE (greenfield)"}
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
| `target_mode` | enum | "greenfield" (create new) or "existing" (configure operator container) |
| `decision` | enum | "apply-elected", "declined", or "n/a" (plan mode) |
| `plan_only_continue` | boolean | True when declined and the build ships un-configured |
| `branch_artifact_path` | path | Path to `analytics-apply-branch.json` (apply mode) |
| `oauth.present` | boolean | OAuth credentials found |
| `integrations.present` | boolean | Integrations config sufficient for the resolved target_mode |
| `integrations.gtm_parent_account` | string | GTM parent account ID (greenfield) |
| `integrations.ga4_parent_account` | string | GA4 parent account ID (greenfield) |
| `integrations.gtm_container_public_id` | string | Existing GTM container public ID (configure-existing) |
| `integrations.ga4_measurement_id` | string | Existing GA4 measurement ID (configure-existing) |
| `gsc.configured` | boolean | GSC site URL configured (optional) |
| `gsc.site_url` | string | URL-encoded GSC site URL |

---

## Integrations Config Format

Expected format at `/.spec/shared/business/integrations/google-analytics.yaml`.
All fields here are **non-secret**. OAuth secret values are env-only and never
written to this file.

```yaml
gtm:
  # Greenfield (create a new container):
  parent_account_id: "accounts/123456789"
  # Configure-existing (operator-supplied container) — omit parent_account_id:
  container_public_id: "GTM-XXXXXXX"

ga4:
  # Greenfield (create a new property):
  parent_account_id: "123456789"
  # Configure-existing — reuse an operator property/stream:
  measurement_id: "G-XXXXXXXXXX"
  property_id: "123456789"

# Optional explicit apply election (skips the prompt when API mode is disabled):
analytics_apply:
  decision: apply   # or: declined

# Optional
default_timezone: "America/Los_Angeles"
default_currency: "USD"
```

Provide EITHER the greenfield parent accounts OR the configure-existing target
IDs. When both are present, the existing target IDs win (`target_mode: existing`).

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_CREDENTIALS` | apply elected + creds/IDs missing | `HALT: MISSING_CREDENTIALS: Apply elected but [names] not configured...` |

A declined run does **not** halt: it records `decision: declined` and ships
un-configured. Re-running preflight after configuring credentials applies later.

---

## Downstream Effects

- `decision: apply-elected` → Proceed to target resolution, create/configure, publish, and write `outputs.json`
- `decision: declined` → Skip API calls; build ships un-configured; the branch artifact records the deliberate decision and the apply-output gate passes
- `target_mode: existing` → `api/resolve-target` resolves the operator container/property before the apply sequence
- `api_mode: disabled` (plan) → Skip API calls; build phase resolves the public analytics ID into the committed sink

---

## Validation

- [ ] OAuth environment variables checked (env-only, never solicited into artifacts)
- [ ] Integrations config file checked
- [ ] target_mode determined (greenfield vs existing)
- [ ] api_mode determined correctly
- [ ] Apply/decline decision resolved
- [ ] Branch artifact written in apply mode (both branches)
- [ ] Parent account IDs OR existing-target IDs extracted (if present)
- [ ] No OAuth secret value written to any artifact
