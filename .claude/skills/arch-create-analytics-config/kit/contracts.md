# Analytics Config Contracts

Hard rules and schemas for `arch-create-analytics-config`. All subroutines must follow these contracts.

## Handoff Validation Contract

### Required Schema

The handoff file must have:
```yaml
$schema: handoff-v1
```

### Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `inputs.project_slug` | string | Project identifier (kebab-case) |
| `outputs.log_path` | path | Where to write execution log |
| `outputs.deliverable_dir` | path | Where to write deliverables |

### Optional Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `inputs.analytics_requirements` | object | null | Analytics requirements (if null, derived from goals) |
| `inputs.client_name` | string | project_slug | Display name for GTM/GA4 |
| `inputs.website_url` | string | - | Website URL for GA4 data stream |
| `inputs.timezone` | string | America/Los_Angeles | GA4 property timezone |
| `inputs.goals` | array | [] | Structured goals (see goals-schema.yaml) |
| `inputs.mode` | enum | plan | `plan` or `apply` |
| `inputs.ecommerce_platform` | enum | custom | Platform hints for implementation |

### Failure Modes

| Condition | Action |
|-----------|--------|
| `$ARGUMENTS` empty | `HALT: MISSING_INPUT: [handoff_path]` |
| `$schema` not `handoff-v1` | `HALT: INVALID_HANDOFF` |
| Missing required field | `HALT: MISSING_INPUT: [field_list]` |

## Mode Handling Contract

### Mode Values

| Mode | API Mutations | Output |
|------|---------------|--------|
| `plan` | No | gtm-desired-state.json with `__TRIGGER_REF__` placeholders |
| `apply` | Yes | Real IDs in outputs.json, resolved trigger IDs |

### Mode Decision Matrix

| Mode | Credentials | Operator election | Result |
|------|-------------|-------------------|--------|
| `plan` | Any | (n/a) | Proceed (no API calls) |
| `apply` | Present | (automatic) | `apply-elected` → resolve target, create/configure, publish, write `outputs.json` |
| `apply` | Missing | apply | `HALT: MISSING_CREDENTIALS` with the missing NAMES; configure and re-run `analytics-apply-preflight` |
| `apply` | Missing | decline | `declined` → ship un-configured; build stays green; the gate passes (records `analytics-apply-branch.json`) |

A missing-credentials apply run is no longer forced to `mode=plan`: declining is
an explicit, recorded branch. See `## Apply Branch Contract` below for the
authoritative decision matrix and the `analytics-apply-branch.json` source of truth.

### API Mode Detection

Check environment variables:
```
GOOGLE_OAUTH_CLIENT_ID
GOOGLE_OAUTH_CLIENT_SECRET
GOOGLE_OAUTH_REFRESH_TOKEN
```

AND integrations file at `/.spec/shared/business/integrations/google-analytics.yaml`.

| Condition | api_mode |
|-----------|----------|
| All env vars present AND integrations file exists | `enabled` |
| Any missing | `disabled` |

### GSC Configuration (Optional)

GSC integration is optional. If configured in the integrations file:

```yaml
gsc:
  default_site_url: "https%3A%2F%2Fexample.com%2F"  # URL-encoded
```

| Condition | Result |
|-----------|--------|
| `gsc.default_site_url` present | GSC site check executed |
| `gsc.default_site_url` empty/missing | GSC integration skipped |

**Note:** GSC scope (`https://www.googleapis.com/auth/webmasters`) must be included in OAuth credentials for GSC features to work.

## Derivation Contract

When `analytics_requirements` is null/missing:

1. Skill must read goals from `/.spec/shared/business/goals/conversion.md`
2. Skill must map plain-English goals to structured `goals[]` (see Goal Parsing Contract)
3. Skill must prompt user for consent preferences
4. Skill must write derived inputs to `inputs-derived.json` for audit
5. Derived `analytics_requirements` has same schema as explicit input

### Goal Parsing Contract

Source file: `/.spec/shared/business/goals/conversion.md`

Parsing rules:
- Extract Primary CTA, Secondary CTAs, form fields
- Map each CTA to a `goal_type` via keyword matching (see table below)
- Unmatched items become `goal_type: custom`

| Keywords in CTA | goal_type |
|-----------------|-----------|
| "phone", "call", "tap to call" | `phone_click` |
| "form", "quote", "contact", "inquiry", "consultation" | `form_submission` |
| "book", "schedule", "appointment", "reserve" | `cta_click` |
| "email", "mailto" | `email_click` |
| "download", "PDF", "brochure" | `file_download` |
| "directions", "map", "get directions" | `cta_click` (with maps selector) |
| "newsletter", "subscribe", "sign up" | `signup` |

### Derived Output File

When derivation occurs, write to `deliverable_dir/inputs-derived.json`:
```json
{
  "source_file": "/.spec/shared/business/goals/conversion.md",
  "raw_content": "<extracted CTAs>",
  "derived_goals": [...],
  "derived_analytics_requirements": {...},
  "prompt_answers": {
    "consent": "<user choice>"
  }
}
```

## Deprecated Fields

| Field | Status | Migration |
|-------|--------|-----------|
| `analytics_requirements.events[]` | Deprecated | Use `goals[]` instead; events derived internally |

## Analytics Requirements Contract

### Required Structure

```yaml
analytics_requirements:
  providers:
    ga4: true|false
    gtm: true|false
    clarity: true|false|undefined  # See Clarity Decision section
  clarity:
    project_id: string  # Optional, non-secret public ID
  consent:
    required: true|false
    regions: [eu, us_ca]  # Optional
  spa_mode: true|false
  # events[] is deprecated - use goals[] instead
```

`analytics_requirements.clarity.project_id` is optional except on the
`mode=apply`, `decision=declined`, GTM import branch when Clarity is enabled.
That branch requires the non-secret public value before import generation and
HALTs with `MISSING_IMPORT_INPUT` when it is absent or empty.

### Clarity Decision Rules

| `providers.clarity` value | Action |
|--------------------------|--------|
| `true` | Enable Clarity without asking |
| `false` | Disable Clarity without asking |
| `undefined`/missing | Ask user via AskUserQuestion |

**GTM Requirement:**
```
IF clarity_enabled == true AND container.type != "gtm":
  HALT: INVALID_CONFIG: Clarity requires GTM container. Set container.type to "gtm" or disable Clarity.
```

## Goal Processing Contract

### Trigger Reference Contract

For reliable apply mode execution:

1. Assign stable `trigger_ref` string to each trigger:
   - `all_pages` for baseline pageview trigger
   - `goal_{i}` for goal-derived triggers (i = 0..N-1, in input order)

2. In plan mode, tags use `firingTriggerId: ["__TRIGGER_REF__{trigger_ref}__"]`

3. In apply mode, resolve all `__TRIGGER_REF__*__` placeholders to real trigger IDs

### Required Resources

Every execution must create:

1. **All Pages trigger** (via Tamdoma, not GTM built-in)
2. **GA4 - Config tag** (fires on All Pages, before event tags)
3. **One trigger per goal**
4. **One GA4 event tag per goal**

### E-commerce Goals

E-commerce goal_types (view_item, add_to_cart, purchase, etc.) must include:
- `transaction_id` parameter
- `items` parameter
- `value` parameter
- `currency` parameter

DataLayer variables required:
- `ecommerce.items`
- `ecommerce.value`
- `ecommerce.currency`
- `ecommerce.transaction_id`

### Conversion Marking

Default conversions (mark in GA4 Admin when mode=apply):
- `form_submission` (generate_lead)
- `phone_click` (phone_call)
- `signup` (sign_up)
- `begin_checkout`
- `purchase`

## Output Artifacts Contract

### Required Files (All Modes)

| File | Purpose |
|------|---------|
| `analytics-config.yaml` | Machine-readable config consumed by build skills |
| `gtm-desired-state.json` | Computed GTM payloads (triggers, tags, variables) |
| `client-side-tracking.md` | Developer requirements for dataLayer |
| `implementation-guide.md` | Implementation patterns with fetched docs |
| `api-log.md` | Log of all API calls made |
| `notes.md` | Human-readable assumptions and guidance |

### Conditional Files

| File | Condition |
|------|-----------|
| `outputs.json` | Only if `mode=apply` AND apply was elected and executed |
| `analytics-apply-branch.json` | Always in `mode=apply` (preflight/execute); records the apply/decline decision |
| `gtm-container-import.json` | Only if `mode=apply`, `decision=declined`, container type is `gtm`, and all required public values are non-empty |

### Config File Rules

1. `$schema` must be `analytics-config-v1`
2. `project_slug` must match handoff input
3. Container type should be `gtm` (recommended); `ga4-direct` supported but limits features (no Clarity, no custom tags)
4. `mode` and `api_mode` fields must reflect actual execution
5. Consent default must be `denied` when consent is required or jurisdiction is unknown; it may be `granted` only for confirmed opt-out-only/no-consent-required analytics, and that grant means `analytics_storage` only
6. Public analytics IDs are non-secret and must be written to the committed generated-project sink `src/data/analytics.public.json`
7. `container.public_id_sink.key` must be `gtm_container_id` for `gtm` and `ga4_measurement_id` for `ga4-direct`

## Apply Branch Contract

Programmatic apply is the reachable default for the `analytics-apply-preflight`
and `analytics-apply-execute` phases (both carry `inputs.mode: apply`). Declining
is an explicit operator decision, not a silent skip.

### Branch Artifact (`analytics-apply-branch.json`)

`api/check-credentials` writes this file into `deliverable_dir` on every apply-mode
run on the apply-elected and declined branches, and `apply/offer-import-preflight`
writes it on the `offer-import` branch. It is the source of truth
for the `analytics-apply-output` and `offer-import-verify` gates and must exist
even when `outputs.json` does not (declined/plan-only/offer-import runs never
produce `outputs.json`).

```json
{
  "$schema": "analytics-apply-branch-v1",
  "decision": "apply-elected | declined | offer-import",
  "offer_slug": "string | null",
  "mode": "apply",
  "api_mode": "enabled | disabled",
  "target_mode": "greenfield | existing",
  "oauth_present": true,
  "integrations_present": true,
  "missing_env": ["GOOGLE_OAUTH_* var NAMES only, never values"],
  "missing_integrations": ["non-secret integration field NAMES missing for target_mode, e.g. ga4.property_id"],
  "existing_targets": {
    "gtm_container_public_id": "GTM-XXXX | null",
    "ga4_measurement_id": "G-XXXX | null",
    "ga4_property_id": "string | null"
  },
  "plan_only_continue": true
}
```

**Secret rule:** the artifact carries only the decision, non-secret IDs, and
missing-env-var NAMES. OAuth secret values are env-only and never written here.

### Decision Matrix (apply mode)

| api_mode | Operator election | Result |
|----------|-------------------|--------|
| enabled | (automatic) | `apply-elected` → resolve target, create/configure, publish, write `outputs.json` |
| disabled | apply | `HALT: MISSING_CREDENTIALS` with the missing names; configure and re-run preflight |
| disabled | decline | `declined` → ship un-configured; build stays green; gate passes |
| any | landing offer walk | `offer-import` → operator Merge import; gates pass via `offer-import-verify` |

### Declined GTM Import Matrix

| Branch | `gtm-container-import.json` result |
|--------|------------------------------------|
| `mode=plan` | Not written; the internal desired state is not an import claim |
| `mode=apply`, `decision=apply-elected` | Not written; the credentialed API path configures and publishes GTM |
| `mode=apply`, `decision=declined`, container type `gtm`, all required public values present | Written by `scripts/serialize-gtm-import.js` (`apply/declined-import` on the execute route, `write-deliverables` Step 4 on the plan/full route) and checked by the `analytics-apply-output` gate via `verify-gtm-import.js` |
| `mode=apply`, `decision=declined`, container type `gtm`, any required public value missing | `HALT: MISSING_IMPORT_INPUT` naming every missing field; no import is written |
| Container type `ga4-direct` | Not written; no GTM import applies |

The declined GTM branch requires a non-empty `measurement_id`, a non-empty `public_id` (from `integrations.gtm_container_public_id`), and, when
Clarity is enabled, a non-empty `clarity_project_id`. Missing values are an
`INVALID_CONFIG`-class failure reported as `MISSING_IMPORT_INPUT`; the
serializer validates all required values before writing the import file.

### Target Modes (configure-existing)

| target_mode | Trigger | Needs |
|-------------|---------|-------|
| `greenfield` | No existing IDs in integrations | OAuth + `gtm.parent_account_id` + `ga4.parent_account_id` |
| `existing` | `gtm.container_public_id` and/or GA4 IDs present | OAuth + `gtm.container_public_id` + `ga4.property_id` (no parent accounts; `resolve-target` HALTs without `ga4.property_id`) |

`api/resolve-target` resolves the target before `workspace-resolver`. Configure-existing
is bounded-idempotent (create-or-skip on exact name; HALT on ambiguity) and HALTs
on an already Tamdoma-published container. Update-in-place is out of scope.

## Clarity Configuration Contract

### GTM Tag Requirements

When `clarity_enabled == true`:

1. **Tag type:** Custom HTML
2. **Firing trigger:** All Pages (`__TRIGGER_REF__all_pages__`)
3. **Consent settings:** `consentStatus: "needed"` for `analytics_storage`
4. **Tag firing option:** `oncePerLoad`

### Variable Requirement

Clarity project ID is stored as GTM Constant variable:
- Variable Name: `const - Clarity Project ID`
- Variable Type: Constant
- Value: User's Clarity project ID

NOT stored in environment variables.

### CSP Hints

When Clarity enabled, add to `security.csp_hints`:
```yaml
script_src:
  - https://www.clarity.ms
  - https://*.clarity.ms
  - https://c.bing.com
connect_src:
  - https://www.clarity.ms
  - https://*.clarity.ms
  - https://c.bing.com
img_src:
  - https://www.clarity.ms
  - https://*.clarity.ms
  - https://c.bing.com
```

When GTM is enabled, add `https://www.googletagmanager.com` to `script_src`, `connect_src`, `img_src`, `style_src`, and `frame_src`.

When GA4 is enabled, add `https://www.google-analytics.com` and `https://region1.google-analytics.com` to `img_src`, and add `https://www.google-analytics.com`, `https://analytics.google.com`, and `https://region1.google-analytics.com` to `connect_src`.

## Consent Mode Contract

### Consent Modes

| Mode | Description |
|------|-------------|
| `none` | No consent UI, follows `privacy.consent.default` |
| `external_cmp` | External consent platform (OneTrust, Cookiebot) |
| `simple_banner` | Built-in cookie consent banner |

An absent `regions` key is resolved by the analyze-requirements Step 2
jurisdiction check; `[us]` is the default no-opt-in value for a US-only
audience. Explicit `regions: []` means apply to all and is treated as
consent-required (fail-closed). A confirmed no-consent-required/opt-out-only
answer must not use an empty region array as its only signal; use `[us]` with
`default: granted`.

### Consent Gating Requirement

When `privacy.consent.default: denied`:
- Site must set Consent Mode defaults before loading GTM
- OR delay loading GTM until consent granted

See `libraries/consent-patterns.md` for implementation patterns.

### Clarity Consent Note

Clarity does not automatically respect Consent Mode. The GTM tag must be explicitly configured with `consentSettings.consentStatus: "needed"` for `analytics_storage`.

## Execution Log Contract

### Required Sections

| Section | Content |
|---------|---------|
| Summary | Provider(s), consent mode, goal count, mode, API mode |
| Created Resources | List of GTM/GA4 resources (if mode=apply) |
| Deliverables Created | Paths to all output files |
| Decisions | Consent default, GTM-first rationale, mode decision |
| Handoff Notes | What build skill needs to know |

### Return Format

```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include content samples, explanations, or next steps.

## Validation Checklist

### Input Validation
- [ ] Step 0 (Load Handoff) executed first
- [ ] Input Validation block printed and verified
- [ ] No invented data used for missing inputs (HALT instead)

### Mode Handling
- [ ] Mode correctly determined (plan vs apply)
- [ ] If mode=apply, credentials missing, and apply elected: HALT; if declined, ship un-configured (branch artifact records the decision)
- [ ] If mode=plan: no API mutations made
- [ ] gtm-desired-state.json written in both modes

### Goal Processing
- [ ] All goals mapped using goal-event-mapping.md
- [ ] Custom goals have required custom config
- [ ] GA4 - Config tag exists and fires on All Pages
- [ ] Tags reference triggers via `__TRIGGER_REF__` in plan output
- [ ] Apply mode resolves all `__TRIGGER_REF__*__` placeholders
- [ ] E-commerce goals have dataLayer variable setup
- [ ] Conversions identified and marked (if mode=apply)

### Clarity Processing
- [ ] If handoff has `providers.clarity: true`, Clarity enabled without asking
- [ ] If handoff has `providers.clarity: false`, Clarity disabled without asking
- [ ] If handoff has `providers.clarity: undefined/missing`, user was asked
- [ ] If Clarity enabled, GTM Custom HTML tag in gtm-desired-state.json
- [ ] If Clarity enabled, tag fires on All Pages trigger
- [ ] If Clarity enabled, tag has consent settings
- [ ] If Clarity enabled, `security.csp_hints` includes Clarity script, connect, and image origins
- [ ] If Clarity enabled with ga4-direct container: HALT

### Config Quality
- [ ] `$schema` is `analytics-config-v1`
- [ ] Container type is `gtm` (or `ga4-direct` if explicitly requested)
- [ ] Consent default is `denied` for opt-in or unknown regions
- [ ] Consent default is `granted` only for confirmed opt-out-only/no-consent-required analytics
- [ ] CSP hints include all required domains
- [ ] No placeholder text in deliverables
