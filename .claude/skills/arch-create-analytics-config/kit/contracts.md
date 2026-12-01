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
| `inputs.privacy_context_path` | path | Path to the confirmed privacy-context record (`privacy-context.yaml`); authority for consent regions and Clarity |
| `outputs.log_path` | path | Where to write execution log |
| `outputs.deliverable_dir` | path | Where to write deliverables |

### Optional Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `inputs.analytics_requirements` | object | null | Requirements overlay over the privacy-context record base (see Analytics Requirements Contract) |
| `inputs.client_name` | string | project_slug | Display name for GTM/GA4 |
| `inputs.website_url` | string | - | Website URL for GA4 data stream |
| `inputs.timezone` | string | America/Los_Angeles | GA4 property timezone |
| `inputs.mode` | enum | plan | `plan` or `apply` |
| `inputs.ecommerce_platform` | enum | custom | Platform hints for implementation |

`inputs.goals` is retired: goals always derive from `conversion.md`. A supplied `goals` key halts `RETIRED_INPUT`.

### Failure Modes

| Condition | Action |
|-----------|--------|
| `$ARGUMENTS` empty | `HALT: MISSING_INPUT: [handoff_path]` |
| `$schema` not `handoff-v1` | `HALT: INVALID_HANDOFF` |
| Missing required field | `HALT: MISSING_INPUT: [field_list]` |
| `inputs.goals` key present | `HALT: RETIRED_INPUT: [goals] — goals always derive from conversion.md` |
| Record missing, unparseable, or missing a required key | `HALT: MISSING_INPUT: [privacy_context_path]` naming the cause |
| Supplied value differs from a record-owned key | `HANDOFF_CONFLICT: <key>: handoff=<value> record=<value> (record wins)` logged and collected before generation |

## Mode Handling Contract

### Mode Values

| Mode | API Mutations | Output |
|------|---------------|--------|
| `plan` | No | gtm-desired-state.json with `__TRIGGER_REF__` placeholders |
| `apply` (apply-elected) | Yes | gtm-container-import.json, then real IDs and the live readback in outputs.json |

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

Goals always derive from `/.spec/shared/business/goals/conversion.md`. The privacy-context record at `inputs.privacy_context_path` is the authority for consent regions and Clarity; the skill never prompts for either.

1. Skill must read goals from `/.spec/shared/business/goals/conversion.md`
2. Skill must map plain-English goals to structured `goals[]` (see Goal Parsing Contract)
3. Skill must load the privacy-context record (missing/unparseable/incomplete `HALT: MISSING_INPUT: [privacy_context_path]`). Record shape:

   ```yaml
   territories:
     operating: [...]
     targeted: [...]
   legal_jurisdiction: "..."   # optional
   consent_scope:
     regions: [us|us_ca|eu|uk|br, ...]
   governing_law: "..."
   clarity: on | off
   advertising: on | off   # optional; absent means off. A present value outside on/off halts MISSING_INPUT.
   source: "..."
   confirmed_by: "..."
   confirmed_at: "YYYY-MM-DD"
   ```

4. The effective `analytics_requirements` is the record-derived base (`consent.regions` ← `consent_scope.regions`, `providers.clarity` ← `clarity`, `consent.ad_signals` ← `advertising == "on"`) overlaid by any supplied requirements on recognized keys only
5. Skill must write `inputs-derived.json` for audit on every path (supplied and derived)
6. A supplied value differing from a record-owned key is logged `HANDOFF_CONFLICT` and the record value wins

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

Write to `deliverable_dir/inputs-derived.json` on every path (supplied and derived):
```json
{
  "source_file": "/.spec/shared/business/goals/conversion.md",
  "raw_content": "<extracted CTAs>",
  "derived_goals": [...],
  "derived_analytics_requirements": {...},
  "privacy_context_path": "<path to the record>",
  "conflicts": ["HANDOFF_CONFLICT: <key>: handoff=<value> record=<value> (record wins)", ...]
}
```

## Deprecated Fields

| Field | Status | Migration |
|-------|--------|-----------|
| `analytics_requirements.events[]` | Deprecated | Use `goals[]` instead; events derived internally |

## Analytics Requirements Contract

### Typed Overlay Shape

A supplied `analytics_requirements` is a presence-based overlay on the
record-derived base. Recognized keys:

```yaml
analytics_requirements:
  providers:
    ga4: true|false
    gtm: true|false
    clarity: true|false   # record-owned; a differing value is a HANDOFF_CONFLICT, record wins
  clarity:
    project_id: string  # Optional, non-secret public ID
  consent:
    required: true|false
    regions: [eu, us_ca]  # record-owned; a differing value is a HANDOFF_CONFLICT, record wins
    ad_signals: true|false  # record-owned (from the record's advertising); a differing value is a HANDOFF_CONFLICT, record wins
    mode: none|external_cmp|simple_banner
  container:
    type: gtm|ga4-direct
  events: [...]
  # events[] is deprecated - use goals[] instead
```

Unrecognized keys are logged and dropped. Overlay applies by key presence, so
explicit `false` and `[]` values are kept. The resolved
`providers.clarity` is always defined — `undefined` no longer occurs.

`analytics_requirements.clarity.project_id` is optional except on the
`mode=apply` GTM import branches (`apply-elected` and `declined`) when Clarity
is enabled. Those branches require the non-secret public value before import generation and
HALTs with `MISSING_IMPORT_INPUT` when it is absent or empty.

### Clarity Decision Rules

| `providers.clarity` value | Action |
|--------------------------|--------|
| `true` | Enable Clarity |
| `false` | Disable Clarity |

`providers.clarity` is always resolved from the privacy-context record
(`clarity_source: record`); the subroutine never asks the user.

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

3. `scripts/serialize-gtm-import.js` resolves every `__TRIGGER_REF__*__` placeholder in the import file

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
| `gtm-container-import.json` | Only if `mode=apply`, `decision` is `apply-elected` or `declined`, container type is `gtm`, and all required public values are non-empty |

### Config File Rules

1. `$schema` must be `analytics-config-v1`
2. `project_slug` must match handoff input
3. Container type should be `gtm` (recommended); `ga4-direct` supported but limits features (no Clarity, no custom tags)
4. `mode` and `api_mode` fields must reflect actual execution
5. Consent default must be `denied` when consent is required or jurisdiction is unknown; it may be `granted` only for confirmed opt-out-only/no-consent-required analytics, and that grant covers the offered scope: `analytics_storage`, plus the three ad signals when `consent.ad_signals` is true
6. Public analytics IDs are non-secret and must be written to the committed generated-project sink `src/data/analytics.public.json`
7. `container.public_id_sink.key` must be `gtm_container_id` for `gtm` and `ga4_measurement_id` for `ga4-direct`

## Apply Branch Contract

The election rules live in `api/check-credentials` Step 4.

### Branch Artifact (`analytics-apply-branch.json`)

`api/check-credentials` writes this file into `deliverable_dir` on every apply-mode
run on the apply-elected and declined branches. It is the source of truth
for the `analytics-apply-output` gate and must exist
even when `outputs.json` does not (declined/plan-only runs never
produce `outputs.json`).

```json
{
  "$schema": "analytics-apply-branch-v1",
  "decision": "apply-elected | declined",
  "mode": "apply",
  "api_mode": "enabled | disabled",
  "oauth_present": true,
  "integrations_present": true,
  "missing_env": ["GOOGLE_OAUTH_* var NAMES only, never values"],
  "missing_integrations": ["public-ID field NAMES missing, e.g. ga4.property_id"],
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

### Decision Matrix

| Mode | Credentials | Operator election | Result |
|------|-------------|-------------------|--------|
| `plan` | Any | (n/a) | Proceed (no API calls) |
| `apply` | Present, access check passes | apply (blueprint default) | `apply-elected` → build the import file, push it through the API, publish, read back, write `outputs.json` |
| `apply` | Missing | apply | `HALT: MISSING_CREDENTIALS` with the missing NAMES; add them to `.env` and re-run `analytics-apply-preflight` |
| `apply` | Present, access check fails | apply | `HALT: ACCESS_CHECK_FAILED` with Google's error; fix access or IDs and re-run |
| `apply` | Any | decline | `declined` → JSON container import for the operator, zero API calls (records `analytics-apply-branch.json`) |

### Declined GTM Import Matrix

| Branch | `gtm-container-import.json` result |
|--------|------------------------------------|
| `mode=plan` | Not written; the internal desired state is not an import claim |
| `mode=apply`, `decision=apply-elected`, container type `gtm` | Written by `apply/declined-import` inside `apply/execute-run`, checked by `verify-gtm-import.js`, then pushed through the API by `scripts/apply-gtm-api.ts` |
| `mode=apply`, `decision=declined`, container type `gtm`, all required public values present | Written by `scripts/serialize-gtm-import.js` (`apply/declined-import` inside `apply/execute-run` on the execute route, `write-deliverables` Step 4 on the plan/full route) and checked by the `analytics-apply-output` gate via `verify-gtm-import.js` |
| `mode=apply`, `decision=declined`, container type `gtm`, any required public value missing | `HALT: MISSING_IMPORT_INPUT` naming every missing field; no import is written |
| Container type `ga4-direct` | Not written; no GTM import applies |

The declined GTM branch requires a non-empty `measurement_id`, a non-empty `public_id` (from `integrations.gtm_container_public_id`), and, when
Clarity is enabled, a non-empty `clarity_project_id`. Missing values are an
`INVALID_CONFIG`-class failure reported as `MISSING_IMPORT_INPUT`; the
serializer validates all required values before writing the import file.

### Apply Target

Apply configures existing resources only. See `apply/execute-run` Step 3c.

### Shared GA4 Property

- One GA4 property and one web stream serve every workspace. Reports split
  landing-pages traffic from website traffic by the built-in Hostname dimension.
- Add no extra event parameter, custom dimension, or per-workspace property key
  for this split.
- Each workspace has one GTM container with one hub-level tag set. Resource
  names are never offer-scoped. `page_location` on every event identifies the
  page, offer and variant. Lead events also carry `form_location`
  (`offer/<slug>/<form>` on offer pages).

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

### CSP Contributions

When Clarity enabled, add to `security.csp_contributions` (each item also carries
`producer: analytics`, `origin: analytics-config`, `applicability: production`):
```yaml
- directive: script-src
  source: https://www.clarity.ms
  request_kind: script
- directive: script-src
  source: https://*.clarity.ms
  request_kind: script
- directive: script-src
  source: https://c.bing.com
  request_kind: script
- directive: connect-src
  source: https://www.clarity.ms
  request_kind: fetch
- directive: connect-src
  source: https://*.clarity.ms
  request_kind: fetch
- directive: connect-src
  source: https://c.bing.com
  request_kind: fetch
- directive: img-src
  source: https://www.clarity.ms
  request_kind: image
- directive: img-src
  source: https://*.clarity.ms
  request_kind: image
- directive: img-src
  source: https://c.bing.com
  request_kind: image
```

When GTM is enabled, add `https://www.googletagmanager.com` contributions for `script-src`, `connect-src`, `img-src`, `style-src`, and `frame-src`.

When GA4 is enabled, add `https://www.google-analytics.com` and `https://region1.google-analytics.com` `img-src` contributions, and `https://www.google-analytics.com`, `https://analytics.google.com`, and `https://region1.google-analytics.com` `connect-src` contributions.

When the `google_ads` record method is `native_tags`, add Google's documented
Ads origins per the Tag Platform CSP guide table (its `script-src-elem` rows
written as `script-src` per the schema enum; no `www.google.<TLD>` regional
rows). Under `ga4_import` or `none` none of these rows are added (each item also
carries `producer: analytics`, `origin: analytics-config`,
`applicability: production`):
```yaml
- directive: script-src
  source: https://www.googleadservices.com
  request_kind: script
- directive: script-src
  source: https://www.google.com
  request_kind: script
- directive: img-src
  source: https://www.googleadservices.com
  request_kind: image
- directive: img-src
  source: https://googleads.g.doubleclick.net
  request_kind: image
- directive: img-src
  source: https://pagead2.googlesyndication.com
  request_kind: image
- directive: img-src
  source: https://www.google.com
  request_kind: image
- directive: connect-src
  source: https://www.googleadservices.com
  request_kind: fetch
- directive: connect-src
  source: https://googleads.g.doubleclick.net
  request_kind: fetch
- directive: connect-src
  source: https://pagead2.googlesyndication.com
  request_kind: fetch
- directive: connect-src
  source: https://www.google.com
  request_kind: fetch
- directive: connect-src
  source: https://ad.doubleclick.net
  request_kind: fetch
```

When `privacy.consent.ad_signals` is true, also add `https://*.google.com` and `https://*.g.doubleclick.net` `img-src` and `connect-src` contributions, and a `https://pagead2.googlesyndication.com` `connect-src` contribution.

## Consent Mode Contract

### Consent Modes

| Mode | Description |
|------|-------------|
| `none` | No consent UI, follows `privacy.consent.default` |
| `external_cmp` | External consent platform (OneTrust, Cookiebot) |
| `simple_banner` | Built-in cookie consent banner |

Consent regions come only from the privacy-context record's
`consent_scope.regions` — there is no signals check and no prompt; `[us]`
is valid only as a record-confirmed US-only audience. Explicit `regions: []`
means apply to all and is treated as consent-required (fail-closed). A
confirmed no-consent-required/opt-out-only record must not use an empty region
array as its only marker; record `[us]` resolves `default: granted`.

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
- [ ] E-commerce goals have dataLayer variable setup

### Clarity Processing
- [ ] `providers.clarity` resolved from the privacy-context record (always defined)
- [ ] If record has `clarity: on`, Clarity enabled
- [ ] If record has `clarity: off`, Clarity disabled
- [ ] If Clarity enabled, GTM Custom HTML tag in gtm-desired-state.json
- [ ] If Clarity enabled, tag fires on All Pages trigger
- [ ] If Clarity enabled, tag has consent settings
- [ ] If Clarity enabled, `security.csp_contributions` includes Clarity script, connect, and image origins
- [ ] If Clarity enabled with ga4-direct container: HALT

### Config Quality
- [ ] `$schema` is `analytics-config-v1`
- [ ] Container type is `gtm` (or `ga4-direct` if explicitly requested)
- [ ] Consent default is `denied` for opt-in or unknown regions
- [ ] Consent default is `granted` only for confirmed opt-out-only/no-consent-required analytics
- [ ] CSP contributions include all required domains
- [ ] No placeholder text in deliverables
