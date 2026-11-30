---
name: prep/load-handoff
parent_skill: arch-create-analytics-config
version: "1.1.0"
description: |
  Loads and validates handoff JSON from $ARGUMENTS.
  Loads and parses the privacy-context record at privacy_context_path.
  Extracts inputs and output paths for downstream processing.
  BLOCKING: Must execute before any other work.
inputs:
  required:
    - key: handoff_path
      type: path
      description: "Path to handoff JSON file (from $ARGUMENTS)"
outputs:
  - key: project_slug
    type: string
    description: "Project identifier"
  - key: client_name
    type: string
    description: "Display name for GTM/GA4"
  - key: website_url
    type: string
    description: "Website URL for data stream"
  - key: timezone
    type: string
    description: "GA4 property timezone"
  - key: mode
    type: enum
    description: "Execution mode ('plan' or 'apply')"
  - key: privacy_context_path
    type: path
    description: "Path to the confirmed privacy-context record"
  - key: privacy_context
    type: object
    description: "Parsed privacy-context record (territories, consent_scope, governing_law, clarity)"
  - key: ecommerce_platform
    type: enum
    description: "E-commerce platform for implementation hints"
  - key: analytics_requirements
    type: object
    description: "Provider and consent requirements overlay (or null to derive)"
  - key: blueprint
    type: string
    description: "Blueprint name from a blueprint-mode handoff (or null)"
  - key: google_ads
    type: object
    description: "google_ads record of google-analytics.yaml (advertising-landing-page blueprint only; else null)"
  - key: log_path
    type: path
    description: "Where to write execution log"
  - key: deliverable_dir
    type: path
    description: "Where to write deliverables"
---

# Load Handoff

## Purpose

Parses the handoff JSON file, validates its schema, loads and parses the privacy-context record, and extracts all inputs and output paths. This is the BLOCKING first step - no other work proceeds until handoff is successfully loaded.

## When to Use

- Always first step in skill execution
- Dispatcher calls this before any other subroutine

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `$ARGUMENTS` | Skill invocation | Path to handoff JSON file |

## Process

### Step 1: Validate Arguments

```
IF $ARGUMENTS is empty OR null:
  HALT: MISSING_INPUT: [handoff_path]
```

### Step 2: Read Handoff File

```
handoff = Read($ARGUMENTS)

IF file not found OR read error:
  HALT: HANDOFF_NOT_FOUND: {$ARGUMENTS}
```

### Step 3: Validate Schema

```
IF handoff.$schema != "handoff-v1":
  HALT: INVALID_HANDOFF: Expected $schema "handoff-v1", got "{handoff.$schema}"
```

### Step 4: Extract Required Inputs

```yaml
# Retired input (HALT if present)
IF handoff.inputs.goals key is present:
  HALT: RETIRED_INPUT: [goals] — goals always derive from conversion.md

# Required inputs (HALT if missing)
project_slug: handoff.inputs.project_slug

IF project_slug is missing:
  HALT: MISSING_INPUT: [project_slug]

privacy_context_path: handoff.inputs.privacy_context_path

IF privacy_context_path is missing:
  HALT: MISSING_INPUT: [privacy_context_path]

# Optional input (derive if missing)
analytics_requirements: handoff.inputs.analytics_requirements

IF analytics_requirements is missing OR empty:
  SET analytics_requirements = null
  Log: "analytics_requirements not provided; record-derived base applies (goals derive from /.spec/shared/business/goals/conversion.md)"
```

### Step 5: Load Privacy-Context Record

```yaml
privacy_context_raw = Read(privacy_context_path)

IF file not found OR read error:
  HALT: MISSING_INPUT: [privacy_context_path] — record file not found: {privacy_context_path}

privacy_context = ParseYAML(privacy_context_raw)

IF parse error:
  HALT: MISSING_INPUT: [privacy_context_path] — record is not parseable YAML: {privacy_context_path}

# Required record keys (HALT naming the missing key)
FOR key in [territories.operating, territories.targeted, consent_scope.regions,
            governing_law, clarity, source, confirmed_by, confirmed_at]:
  IF privacy_context.{key} is missing:
    HALT: MISSING_INPUT: [privacy_context_path] — record missing required key: {key}

IF privacy_context.clarity not in ["on", "off"]:
  HALT: MISSING_INPUT: [privacy_context_path] — record clarity must be "on" or "off", got "{privacy_context.clarity}"

IF privacy_context.advertising is present AND privacy_context.advertising not in ["on", "off"]:
  HALT: MISSING_INPUT: [privacy_context_path] — record advertising must be "on" or "off", got "{privacy_context.advertising}"
  # absent advertising is valid (means off); only a present value is validated
```

The record shape (see `kit/contracts.md`):

```yaml
territories:
  operating: [...]   # regions/countries the business operates in
  targeted: [...]    # regions/countries the site targets
legal_jurisdiction: "..."   # optional
consent_scope:
  regions: [us|us_ca|eu|uk|br, ...]  # confirmed consent regions; [] = global/unknown, deny-first
governing_law: "..."
clarity: on | off
advertising: on | off   # optional; absent means off
source: "..."
confirmed_by: "..."
confirmed_at: "YYYY-MM-DD"
```

### Step 6: Extract Optional Inputs

```yaml
# Optional inputs (use defaults if missing)
client_name: handoff.inputs.client_name OR project_slug
website_url: handoff.inputs.website_url OR null
timezone: handoff.inputs.timezone OR "America/Los_Angeles"
mode: handoff.inputs.mode OR "plan"
ecommerce_platform: handoff.inputs.ecommerce_platform OR "custom"
subroutines: resolved route entries OR []
blueprint: handoff.blueprint OR null   # set on blueprint-mode handoffs
```

### Step 6b: Load the Google Ads Record (advertising-landing-page)

```yaml
google_ads = null
integrations_path = "/.spec/shared/business/integrations/google-analytics.yaml"

IF blueprint == "advertising-landing-page":
  google_ads = ParseYAML(Read(integrations_path)).google_ads   # file missing = record absent

  IF google_ads is missing:
    HALT: ADS_METHOD_MISSING: {integrations_path} has no google_ads record; the advertising-landing-page blueprint needs exactly one google_ads.method — ga4_import, native_tags or none (shape: _shared/subroutines/connectors/setup/google-oauth.md Step 6)

  IF google_ads.method not in ["ga4_import", "native_tags", "none"]:
    HALT: ADS_METHOD_MISSING: google_ads.method must be exactly one of "ga4_import", "native_tags" or "none", got "{google_ads.method}"; other ad platforms are unsupported

  IF google_ads.source is missing OR empty:
    HALT: ADS_METHOD_MISSING: google_ads.source is missing or empty; record the operator decision for method {google_ads.method}

  IF google_ads.method == "ga4_import" AND google_ads.customer_id is not 10 digits (dashes optional):
    HALT: ADS_METHOD_MISSING: google_ads.customer_id must be the 10-digit Google Ads customer ID for method ga4_import, got "{google_ads.customer_id}"

  IF google_ads.method == "native_tags":
    IF google_ads.source is whitespace-only:
      HALT: ADS_METHOD_MISSING: google_ads.source is whitespace-only; record the operator decision for method native_tags
    IF google_ads.conversion_id is missing OR google_ads.conversion_id does not match AW-<digits> (/^AW-\d+$/):
      HALT: ADS_METHOD_MISSING: google_ads.method native_tags needs conversion_id as the full Ads conversion ID in the form AW-<digits>, got "{google_ads.conversion_id}"
    IF google_ads.labels is missing OR google_ads.labels.generate_lead is missing or blank OR google_ads.labels.phone_call is missing or blank:
      HALT: ADS_METHOD_MISSING: google_ads.method native_tags needs non-blank labels generate_lead and phone_call (labels: {generate_lead: ..., phone_call: ...}); both conversion labels come from the Google Ads account
    IF google_ads.labels carries any key other than exactly generate_lead and phone_call:
      HALT: ADS_METHOD_MISSING: google_ads.method native_tags labels are exactly generate_lead and phone_call; extra label key(s) rejected: {extra keys} — one conversion action per goal, no other keys
```

The consent checks (`ADS_CONSENT_MISSING` for `ga4_import` and `native_tags`)
and the `native_tags` container check (`INVALID_CONFIG` when the container is
not `gtm`) run in `prep/analyze-requirements` Step 6. The apply run proves the
GA4 Google Ads link (`ADS_LINK_MISSING` in `apply/execute-run`); native tags
are proven by the container readback instead.

### Step 7: Extract Output Paths

```yaml
# Required output paths
log_path: handoff.outputs.log_path
deliverable_dir: handoff.outputs.deliverable_dir

IF log_path is missing:
  HALT: MISSING_OUTPUT_PATH: [log_path]

IF deliverable_dir is missing:
  HALT: MISSING_OUTPUT_PATH: [deliverable_dir]
```

### Step 8: Validate Mode

```
IF mode not in ["plan", "apply"]:
  HALT: INVALID_MODE: mode must be "plan" or "apply", got "{mode}"
```

### Step 9: Return Extracted Data

```
HANDOFF_LOADED
==============
Project: {project_slug}
Mode: {mode}
Privacy Context: {privacy_context_path}
Output: {deliverable_dir}
Log: {log_path}

--- INPUTS ---
project_slug: {project_slug}
client_name: {client_name}
website_url: {website_url}
timezone: {timezone}
mode: {mode}
ecommerce_platform: {ecommerce_platform}
privacy_context_path: {privacy_context_path}
subroutines: {subroutines}
blueprint: {blueprint}
google_ads: {google_ads}
--- END INPUTS ---

--- PRIVACY_CONTEXT ---
{YAML.stringify(privacy_context)}
--- END PRIVACY_CONTEXT ---

--- ANALYTICS_REQUIREMENTS ---
IF analytics_requirements is null:
  "(not provided; record-derived base applies; goals derive from /.spec/shared/business/goals/conversion.md)"
ELSE:
  {JSON.stringify(analytics_requirements, null, 2)}
--- END ANALYTICS_REQUIREMENTS ---

--- OUTPUT_PATHS ---
log_path: {log_path}
deliverable_dir: {deliverable_dir}
--- END OUTPUT_PATHS ---
```

## Output

Returns extracted handoff data for use by subsequent subroutines:

| Field | Type | Description |
|-------|------|-------------|
| `project_slug` | string | Project identifier |
| `client_name` | string | Display name for GTM/GA4 |
| `website_url` | string | Website URL for data stream |
| `timezone` | string | GA4 property timezone |
| `mode` | enum | "plan" or "apply" |
| `privacy_context_path` | path | Path to the confirmed privacy-context record |
| `privacy_context` | object | Parsed privacy-context record |
| `ecommerce_platform` | enum | Platform for implementation hints |
| `analytics_election` | enum | "apply" or "decline" or null (preflight route only) |
| `analytics_requirements` | object | Provider and consent requirements overlay |
| `blueprint` | string/null | Blueprint name from a blueprint-mode handoff |
| `google_ads` | object/null | google_ads record (advertising-landing-page only) |
| `log_path` | path | Where to write execution log |
| `deliverable_dir` | path | Where to write deliverables |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_INPUT` | $ARGUMENTS empty | `HALT: MISSING_INPUT: [handoff_path]` |
| `HANDOFF_NOT_FOUND` | File doesn't exist | `HALT: HANDOFF_NOT_FOUND: {path}` |
| `INVALID_HANDOFF` | Wrong schema | `HALT: INVALID_HANDOFF: Expected $schema...` |
| `RETIRED_INPUT` | `inputs.goals` key present | `HALT: RETIRED_INPUT: [goals] — goals always derive from conversion.md` |
| `MISSING_INPUT` | Required field missing | `HALT: MISSING_INPUT: [field_list]` |
| `MISSING_INPUT` | Record file missing, unparseable, or missing a required key | `HALT: MISSING_INPUT: [privacy_context_path] — <cause>` |
| `MISSING_OUTPUT_PATH` | Output path missing | `HALT: MISSING_OUTPUT_PATH: [field]` |
| `INVALID_MODE` | Mode not plan/apply | `HALT: INVALID_MODE: ...` |
| `ADS_METHOD_MISSING` | advertising-landing-page blueprint and the google_ads record is absent, has another method, has a missing or empty `source` (or a whitespace-only `source` on method native_tags), ga4_import lacks a 10-digit `customer_id`, or native_tags lacks a `conversion_id` in the form `AW-<digits>`, lacks non-blank `labels` `generate_lead`/`phone_call`, or carries extra `labels` keys beyond exactly `generate_lead` and `phone_call` | `HALT: ADS_METHOD_MISSING: <cause>` |

## Validation

- [ ] $ARGUMENTS provided and non-empty
- [ ] Handoff file exists and readable
- [ ] Schema is `handoff-v1`
- [ ] No `inputs.goals` key (retired; goals derive from conversion.md)
- [ ] `project_slug` present
- [ ] `privacy_context_path` present; record file parses and carries all required keys
- [ ] `privacy_context.clarity` is `on` or `off`
- [ ] `privacy_context.advertising`, when present, is `on` or `off` (absent is valid)
- [ ] `analytics_requirements` present OR null (will derive)
- [ ] `log_path` present
- [ ] `deliverable_dir` present
- [ ] `mode` is valid enum value
- [ ] On the advertising-landing-page blueprint, `google_ads` has exactly one method — `ga4_import` (with a 10-digit `customer_id`), `native_tags` (with `conversion_id` in the form `AW-<digits>`, non-blank `labels` `generate_lead` and `phone_call`, and no extra `labels` keys) or `none` — and a non-empty `source` (whitespace-only admitted for `ga4_import`/`none` as before, rejected for `native_tags`)
