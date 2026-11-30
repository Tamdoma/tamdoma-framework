---
name: api/check-credentials
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Applies the preflight handoff's analytics election (the blueprint binds
  apply; decline means the JSON container import). On apply, checks the
  .env OAuth keys and public target IDs, then signs in and reads the GTM
  container and GA4 web stream without changing them.
inputs:
  required:
    - key: mode
      type: string
      description: "Execution mode from load-handoff ('plan' or 'apply')"
    - key: analytics_election
      type: enum
      values: [apply, decline]
      description: "apply (blueprint default: the API path) or decline (operator asked for the JSON container import this run)"
  optional:
    - key: gtm_container
      type: enum
      values: [workspace]
      description: "workspace: resolve the GTM container only from gtm.workspace_containers.<workspace>; a missing entry halts apply instead of falling back to gtm.container_public_id"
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

Applies the election for this run and proves, read-only, that the apply run
can reach its targets before any real change. The election travels in the
handoff (the blueprint binds apply); this subroutine never asks, never reads a
stored election, and never elects apply because credentials exist.

## When to Use

- After analyzing requirements
- Before any API calls
- To determine if `api_mode` should be "enabled" or "disabled"

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `mode` | From load-handoff | "plan" or "apply" |
| `analytics_election` | Handoff | "apply" (blueprint default) or "decline" (JSON container import) |
| `gtm_container` | Handoff (optional) | "workspace": target only `gtm.workspace_containers.<workspace>`, no default container |

## Process

### Step 1: Check OAuth Environment Variables

The three `GOOGLE_OAUTH_*` values live in the project-root `.env`. Only Bun
processes load that file; a shell `$GOOGLE_OAUTH_*` read or curl never sees
them, and `source .env` is denied. Check them with Bun from the project root,
which prints the missing variable NAMES only (never values):

```bash
bun -e 'console.log(JSON.stringify(["GOOGLE_OAUTH_CLIENT_ID","GOOGLE_OAUTH_CLIENT_SECRET","GOOGLE_OAUTH_REFRESH_TOKEN"].filter((name) => !process.env[name])))'
```

```
missing_env = JSON from stdout          # e.g. ["GOOGLE_OAUTH_REFRESH_TOKEN"]
oauth_present = (missing_env is empty)
```

Operator setup for the three values (Google Cloud project, five scopes, Web
application client, refresh token):
`.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`.

### Step 2: Check Integrations Config

```
integrations_path = "/.spec/shared/business/integrations/google-analytics.yaml"

IF file exists at integrations_path:
  integrations = Read(integrations_path)

  # Public target IDs (non-secret), collected at info-gathering.
  # Each workspace owns its own container: the apply run replaces every
  # resource this skill created in the target container, so two workspaces
  # sharing one container would delete each other's tags. A workspace entry
  # under gtm.workspace_containers wins over the default container_public_id.
  # workspace = the <ws> segment of the handoff's /.spec/workspaces/<ws>/
  # paths (analytics_config_path, deliverable_dir or outputs.log_path), never
  # the SKILL.md `workspace:` category.
  # gtm_container == "workspace" (bound by blueprints whose site must never
  # share the default container) allows no default: a missing workspace entry
  # is a missing integration, so apply halts MISSING_CREDENTIALS.
  IF gtm_container == "workspace":
    gtm_container_public_id = integrations.gtm?.workspace_containers?[workspace]   # GTM-XXXX
  ELSE:
    gtm_container_public_id = integrations.gtm?.workspace_containers?[workspace]
                              ?? integrations.gtm?.container_public_id            # GTM-XXXX
  ga4_measurement_id      = integrations.ga4?.measurement_id           # G-XXXX
  ga4_property_id         = integrations.ga4?.property_id

  # Apply needs all three: the access check and apply-gtm-api.ts resolve the
  # container and the web stream from them.
  missing_integrations = []
  IF gtm_container_public_id is empty:
    missing_integrations.push(gtm_container == "workspace" ? "gtm.workspace_containers.{workspace}" : "gtm.container_public_id")
  IF ga4_property_id is empty: missing_integrations.push("ga4.property_id")
  IF ga4_measurement_id is empty: missing_integrations.push("ga4.measurement_id")
  integrations_present = (missing_integrations is empty)
  IF integrations_present:
    Log: "Integrations config: FOUND"
    Log: "GTM Container: {gtm_container_public_id}"
    Log: "GA4 Property: {ga4_property_id} (measurement {ga4_measurement_id})"
  ELSE:
    Log: "Integrations config: INCOMPLETE (missing {missing_integrations.join(', ')})"
ELSE:
  integrations_present = false
  missing_integrations = [gtm_container == "workspace" ? "gtm.workspace_containers.{workspace}" : "gtm.container_public_id", "ga4.property_id", "ga4.measurement_id"]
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
    Log: "Reason: integrations config missing {missing_integrations.join(', ')}"
```

`api_mode` reports capability only. It never elects apply on its own; the
handoff election is the only apply/decline authority.

### Step 4: Apply the Operator Election

The blueprint phase binds `analytics_election: apply`, so the API path is the
default and the operator only supplies the three `.env` keys. The orchestrator
overrides it with `decline` only when the operator asks for the JSON container
import for this run. A stored business-file election has no effect here, and
this subroutine never asks the operator itself.

```
IF mode == "plan":
  decision = "n/a"
  plan_only_continue = false
  Log: "Mode is 'plan' - API calls will be skipped"
  SKIP to Step 5 (no branch artifact in plan mode)

# mode == "apply" below
IF analytics_election is missing or empty:
  HALT: MISSING_ELECTION: analytics-apply-preflight requires the
  analytics_election handoff input ("apply" or "decline"); the blueprint phase
  binds "apply".

IF analytics_election is not "apply" AND is not "decline":
  HALT: INVALID_ELECTION: analytics_election must be "apply" or "decline",
  got "{analytics_election}".

IF analytics_election == "apply":
  IF !oauth_present:
    HALT: MISSING_CREDENTIALS: Apply elected but {missing_env.join(', ')} not set in the project-root .env. Follow .claude/skills/_shared/subroutines/connectors/setup/google-oauth.md, add them (values stay env-only), then re-run analytics-apply-preflight.
  IF !integrations_present:
    HALT: MISSING_CREDENTIALS: Apply elected but {missing_integrations.join(', ')} not configured in /.spec/shared/business/integrations/google-analytics.yaml.

  # Read-only sign-in and target check (no Google resource changes).
  Run:
    bun .claude/skills/arch-create-analytics-config/scripts/check-google-access.ts \
      --gtm-container "{gtm_container_public_id}" \
      --ga4-property "{ga4_property_id}" \
      --ga4-measurement "{ga4_measurement_id}"
  access_report = JSON from stdout   # {oauth_present, missing_env, access, container_path, stream_id}

  IF exit code != 0:
    HALT: ACCESS_CHECK_FAILED: {stderr verbatim}. Sign-in failed, or Google refused or could not find the target: renew the refresh token, give the OAuth Google account Publish access on the GTM container and Editor access on the GA4 property, or fix the IDs, then re-run analytics-apply-preflight.

  decision = "apply-elected"
  plan_only_continue = false
  Log: "Apply elected; signed in and found {access_report.container_path} and stream {access_report.stream_id}"

# analytics_election == "decline"
ELSE:
  decision = "declined"
  plan_only_continue = true
  Log: "Operator asked for the JSON container import: no Google API calls this run."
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
    "missing_integrations": missing_integrations,   # public-ID field NAMES missing (gtm.container_public_id, ga4.property_id, ga4.measurement_id)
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
| `integrations.present` | boolean | Integrations config carries all three required public IDs |
| `integrations.gtm_container_public_id` | string | Existing GTM container public ID |
| `integrations.ga4_measurement_id` | string | Existing GA4 measurement ID |
| `integrations.ga4_property_id` | string | Existing GA4 property ID |
| `gsc.configured` | boolean | GSC site URL configured (optional) |
| `gsc.site_url` | string | URL-encoded GSC site URL |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_ELECTION` | `analytics_election` absent or empty | `HALT: MISSING_ELECTION: ...` |
| `INVALID_ELECTION` | `analytics_election` not apply/decline | `HALT: INVALID_ELECTION: ...` |
| `MISSING_CREDENTIALS` | apply elected + `.env` keys or public IDs missing | `HALT: MISSING_CREDENTIALS: Apply elected but [names] not ...` |
| `ACCESS_CHECK_FAILED` | apply elected + sign-in, container or stream check failed | `HALT: ACCESS_CHECK_FAILED: [Google error]...` |

## Validation

- [ ] OAuth environment variables checked (env-only, never solicited into artifacts; empty counts as missing)
- [ ] Integrations config file checked (public IDs only)
- [ ] api_mode determined correctly
- [ ] Handoff election applied; no question asked, no stored election read
- [ ] Branch artifact written in apply mode (both branches)
- [ ] No OAuth secret value written to any artifact
