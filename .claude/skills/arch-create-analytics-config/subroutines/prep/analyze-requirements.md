---
name: prep/analyze-requirements
parent_skill: arch-create-analytics-config
version: "1.1.0"
description: |
  Analyzes analytics_requirements to determine container type,
  consent mode, SPA tracking needs, and custom events.
inputs:
  optional:
    - key: analytics_requirements
      type: path
      description: "Path to raw requirements file from load-handoff (or null to derive from conversion.md)"
    - key: goals
      type: array
      description: "Goal definitions array from load-handoff"
outputs:
  - key: container.type
    type: enum
    description: "Container type ('gtm' or 'ga4-direct')"
  - key: providers.ga4
    type: boolean
    description: "Whether GA4 is enabled"
  - key: providers.gtm
    type: boolean
    description: "Whether GTM is enabled"
  - key: providers.clarity
    type: boolean
    description: "Clarity status (true, false, or undefined)"
  - key: clarity.project_id
    type: string
    description: "Non-secret Clarity project ID for declined GTM import generation"
  - key: consent.mode
    type: enum
    description: "Consent mode (none, external_cmp, simple_banner)"
  - key: consent.default
    type: enum
    description: "Consent default state derived from confirmed regions"
  - key: consent.regions
    type: array
    description: "Regions requiring consent"
  - key: tracking.spa_mode
    type: boolean
    description: "Framework default (false); written by analytics/apply-config to the sink"
  - key: tracking.spa_event
    type: string
    description: "Event name for SPA navigation"
  - key: tracking.custom_events
    type: array
    description: "Custom events to track"
  - key: ecommerce.enabled
    type: boolean
    description: "Whether goals contain e-commerce types"
---

# Analyze Requirements

## Purpose

Parses the `analytics_requirements` object and determines configuration decisions for the analytics setup. Produces a normalized configuration object used by downstream subroutines.

## When to Use

- After `prep/load-handoff` completes successfully
- Before making API calls or generating artifacts

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `analytics_requirements` | From load-handoff | Raw requirements object |
| `goals` | From load-handoff | Goal definitions array |

## Process

### Step 0: Check if Derivation Needed

```
IF analytics_requirements is NOT null:
  Log: "Using provided analytics_requirements"
  SKIP to Step 1

ELSE:
  Log: "Deriving analytics_requirements from conversion.md"
  EXECUTE derivation flow (Steps 0a-0e below)
```

### Step 0a: Read Goals Source

```
READ /.spec/shared/business/goals/conversion.md

IF file not found:
  HALT: MISSING_INPUT: /.spec/shared/business/goals/conversion.md required for analytics derivation

EXTRACT:
- Primary CTA line(s)
- Secondary CTA line(s)
- Form fields (for form_submission goals)
- Success metrics (informational)
```

### Step 0b: Parse Goals to goal_type

```
FOR each CTA extracted:
  MATCH against keyword table:

  | Pattern | goal_type | Default selector |
  |---------|-----------|------------------|
  | /phone|call/i | phone_click | a[href^="tel:"] |
  | /form|quote|contact|inquiry|consultation/i | form_submission | thank-you path (/thank-you/) |
  | /book|schedule|appointment|reserve/i | cta_click | [data-track-cta] |
  | /email|mailto/i | email_click | a[href^="mailto:"] |
  | /download|pdf|brochure/i | file_download | a[download], a[href$=".pdf"] |
  | /direction|map/i | cta_click | a[href*="maps.google"], a[href*="maps.apple"] |
  | /newsletter|subscribe|sign.?up/i | signup | form[data-track-form] |

  IF no match:
    SET goal_type = "custom"
    SET needs_review = true

  ADD to derived_goals[]

IF derived_goals is empty:
  HALT: NO_GOALS_FOUND: Could not extract goals from conversion.md
```

### Step 0c: Consent Jurisdiction Prompt

```
READ available business signals first:
  - /.spec/shared/business/business/info.md
  - /.spec/shared/business/goals/audience.md
  - /.spec/shared/business/customers/segments.md
  - any service-area or address files discovered through _shared/business-data-discovery.md

Use those signals only to pre-fill a suggested jurisdiction set. They describe
marketing audience and business context, not legal data jurisdiction, so they
must not auto-decide consent. Explicit `[]` stays fail-closed; `[us]` is the
documented default for a US-only audience.

Use AskUserQuestion:
  Question: "Where will the client operate or receive visitors for analytics consent purposes?"
  Header: "Consent"
  Options:
    - Label: "Opt-in regions"
      Description: "EU, UK, or Brazil visitors require deny-first consent"
    - Label: "California only"
      Description: "California/US opt-out model; no banner required by default"
    - Label: "Global or unknown"
      Description: "Unknown or mixed audience; fail closed with deny-first consent"

MAP response:
  - "Opt-in regions" -> consent: { required: true, regions: [eu] } or confirmed opt-in set
  - "California only" -> consent: { required: false, regions: [us_ca] }
  - "Global or unknown" -> consent: { required: true, regions: [] }

Require explicit operator confirmation. If skipped or unknown, use
{ required: true, regions: [] } so the downstream build treats it as
consent-required (fail-closed). `[us]` is the documented default for a
confirmed US-only audience.
```

### Step 0d: Build Derived Requirements

```yaml
SET analytics_requirements = {
  providers: {
    ga4: true,
    gtm: true
    # clarity: undefined - let decisions/clarity-decision.md handle after container type known
  },
  consent: <from Step 0c>,
  spa_mode: false  # Framework default (MPA); analytics/apply-config writes the sink value
}

SET goals = derived_goals  # From Step 0b

WRITE to deliverable_dir/inputs-derived.json:
{
  "source_file": "/.spec/shared/business/goals/conversion.md",
  "raw_content": <extracted CTAs>,
  "derived_goals": derived_goals,
  "derived_analytics_requirements": analytics_requirements,
  "prompt_answers": {
    "consent": <user choice>
  }
}

Log: "--- DERIVED ANALYTICS_REQUIREMENTS ---"
Log: analytics_requirements as YAML
Log: "--- DERIVED GOALS ---"
Log: derived_goals as YAML
```

### Step 1: Determine Container Type

```
IF analytics_requirements.container?.type == "ga4-direct":
  container_type = "ga4-direct"
  Log: "Container: GA4 Direct (explicit override)"
ELSE:
  container_type = "gtm"
  Log: "Container: GTM (default, recommended)"
```

**Note:** GTM is always preferred. GA4-direct only used if explicitly requested.

### Step 2: Determine Consent Configuration

```yaml
# Resolve regions: absent key triggers the jurisdiction check (both entry paths)
IF analytics_requirements.consent?.regions is absent:
  READ business signals (same set as Step 0c):
    - /.spec/shared/business/business/info.md
    - /.spec/shared/business/goals/audience.md
    - /.spec/shared/business/customers/segments.md
    - service-area or address files via _shared/business-data-discovery.md
  IF signals show a US-only audience:
    consent_regions = [us]
    prompt_required = false
    jurisdiction_source = "signals"
  ELSE:
    Ask the Step 0c jurisdiction question verbatim; unattended ->
      HALT: MISSING_INPUT per _shared/subroutines/validation/blocking-input.md
    consent = <mapped answer, same map as Step 0c>
    consent_regions = consent.regions
    prompt_required = consent.required
    jurisdiction_source = "prompt"
ELSE:
  consent_regions = analytics_requirements.consent.regions  # explicit [] stays fail-closed
  prompt_required = false
  jurisdiction_source = "explicit"

opt_in_regions = ["eu", "uk", "br"]
has_opt_in_region = consent_regions contains any opt_in_regions
regions_apply_to_all = consent_regions.length == 0
clarity_risk = analytics_requirements.providers?.clarity == true
ad_tag_risk = analytics_requirements.ad_tags is truthy
            OR any providers key outside {ga4, gtm, clarity} is truthy
consent_required = (analytics_requirements.consent?.required OR false)
                 OR prompt_required OR regions_apply_to_all OR has_opt_in_region
                 OR clarity_risk OR ad_tag_risk

# Determine consent mode
explicit_consent_mode = analytics_requirements.consent?.mode
IF consent_required AND explicit_consent_mode == "none":
  HALT: INVALID_CONFIG: consent mode "none" is not valid when opt-in or unknown/empty regions apply. Choose "simple_banner" or "external_cmp".
ELSE IF consent_required AND explicit_consent_mode == "external_cmp":
  consent_mode = "external_cmp"
ELSE IF consent_required:
  consent_mode = "simple_banner"
ELSE IF explicit_consent_mode:
  consent_mode = explicit_consent_mode
ELSE:
  consent_mode = "none"

# Determine consent default from the reachable lifecycle
IF consent_mode == "simple_banner" OR consent_mode == "external_cmp":
  consent_default = "denied"
ELSE:
  consent_default = "granted"

Log: "Consent: mode={consent_mode}, default={consent_default}, regions={consent_regions}, jurisdiction_source={jurisdiction_source}"  # jurisdiction_source is signals|prompt when the check ran, explicit otherwise
```

**Valid consent modes:**
- `none`: No consent UI, tracking follows default
- `external_cmp`: External consent platform (OneTrust, Cookiebot)
- `simple_banner`: Built-in cookie consent banner

### Step 3: Determine SPA Tracking

```
# Framework default: false (MPA; full page loads).
# The Astro project does not exist at this phase, so spa_mode is not read
# from analytics_requirements. analytics/apply-config writes the default
# value to the sink.
spa_mode = false
spa_event = "astro:page-load"  # Kept for spa_mode: true sites; unused when false (MPA default)

Log: "SPA Mode: framework default false (written by analytics/apply-config)"
```

### Step 4: Extract Custom Events

```
custom_events = analytics_requirements.events OR []

Log: "Custom Events: {custom_events.length} defined"
FOR each event in custom_events:
  Log: "  - {event.name}: {event.description}"
```

### Step 5: Determine Provider Configuration

```yaml
providers:
  ga4: analytics_requirements.providers?.ga4 OR true  # Default enabled
  gtm: analytics_requirements.providers?.gtm OR true  # Default enabled
  clarity: analytics_requirements.providers?.clarity  # undefined = ask user

clarity:
  project_id: analytics_requirements.clarity?.project_id

Log: "Providers: GA4={providers.ga4}, GTM={providers.gtm}, Clarity={providers.clarity}"
```

### Step 6: Validate Configuration

```
# Clarity requires GTM
IF providers.clarity == true AND container_type != "gtm":
  HALT: INVALID_CONFIG: Clarity requires GTM container. Set container.type to "gtm" or disable Clarity.

# GA4 is required
IF providers.ga4 == false:
  HALT: INVALID_CONFIG: GA4 is required. Cannot disable GA4.
```

### Step 7: Determine E-commerce Mode

```
# Check if any goals are e-commerce types
ecommerce_goal_types = [
  "view_item", "view_item_list", "select_item", "add_to_cart",
  "remove_from_cart", "view_cart", "begin_checkout", "add_shipping_info",
  "add_payment_info", "purchase", "refund", "add_to_wishlist", "view_promotion"
]

has_ecommerce = goals.some(g => ecommerce_goal_types.includes(g.goal_type))

IF has_ecommerce:
  Log: "E-commerce Mode: enabled (goals contain e-commerce types)"
ELSE:
  Log: "E-commerce Mode: disabled"
```

### Step 8: Return Analyzed Configuration

```
REQUIREMENTS_ANALYZED
=====================
Container: {container_type}
Consent: {consent_mode} (default: {consent_default})
SPA Mode: {spa_mode}
E-commerce: {has_ecommerce}
Custom Events: {custom_events.length}

--- CONFIG ---
container:
  type: {container_type}

providers:
  ga4: {providers.ga4}
  gtm: {providers.gtm}
  clarity: {providers.clarity}

clarity:
  project_id: {clarity.project_id}

consent:
  mode: {consent_mode}
  default: {consent_default}
  regions: {consent_regions}

tracking:
  spa_mode: {spa_mode}
  spa_event: {spa_event}
  custom_events: {custom_events.length}

ecommerce:
  enabled: {has_ecommerce}
--- END CONFIG ---
```

## Output

Returns normalized configuration object:

| Field | Type | Description |
|-------|------|-------------|
| `container.type` | enum | "gtm" or "ga4-direct" |
| `providers.ga4` | boolean | GA4 enabled |
| `providers.gtm` | boolean | GTM enabled |
| `providers.clarity` | boolean/undefined | Clarity status |
| `clarity.project_id` | string/undefined | Non-secret Clarity project ID; no empty default is synthesized |
| `consent.mode` | enum | none/external_cmp/simple_banner |
| `consent.default` | enum | "denied" when consent is required, "granted" only for confirmed opt-out-only/no-consent-required analytics |
| `consent.regions` | array | Regions requiring consent |
| `tracking.spa_mode` | boolean | Framework default false; written by analytics/apply-config |
| `tracking.spa_event` | string | Event name for SPA nav |
| `tracking.custom_events` | array | Custom events to track |
| `ecommerce.enabled` | boolean | Has e-commerce goals |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `INVALID_CONFIG` | Clarity without GTM | `HALT: INVALID_CONFIG: Clarity requires GTM...` |
| `INVALID_CONFIG` | GA4 disabled | `HALT: INVALID_CONFIG: GA4 is required...` |

## Validation

- [ ] Container type is valid (gtm or ga4-direct)
- [ ] Consent mode is valid enum
- [ ] Consent default is derived from confirmed regions; absent `regions` resolves via the Step 2 jurisdiction check
- [ ] Explicit `regions: []` stays consent-required and deny-first
- [ ] Opt-out-only no-banner analytics uses `default: granted`
- [ ] Clarity + GTM compatibility checked
- [ ] E-commerce detection complete
- [ ] All custom events have name and description
