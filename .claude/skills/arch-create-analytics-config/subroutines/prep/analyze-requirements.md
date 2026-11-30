---
name: prep/analyze-requirements
parent_skill: arch-create-analytics-config
version: "1.2.0"
description: |
  Builds the effective analytics_requirements from the privacy-context
  record plus any supplied overlay, determines container type,
  consent mode, SPA tracking needs, and custom events.
inputs:
  required:
    - key: privacy_context_path
      type: path
      description: "Path to the confirmed privacy-context record (loaded by load-handoff)"
  optional:
    - key: analytics_requirements
      type: object
      description: "Supplied requirements overlay from load-handoff (or null; the record is the base for consent regions and Clarity)"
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
    description: "Clarity status (always defined; resolved from the privacy-context record)"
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
    description: "Regions requiring consent (record-confirmed)"
  - key: consent.ad_signals
    type: boolean
    description: "Record-owned flag derived from the record's advertising (on → true); true adds the three ad signals to the offered consent scope"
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
  - key: goals
    type: array
    description: "Goal definitions (derived from conversion.md)"
  - key: jurisdiction_source
    type: enum
    description: "'record' when regions/Clarity came only from the record; 'overlay' when recognised overlay keys were applied"
  - key: conflicts
    type: array
    description: "HANDOFF_CONFLICT entries for supplied values overridden by the record"
---

# Analyze Requirements

## Purpose

Builds the effective `analytics_requirements` as a record-derived base plus a presence-based overlay of any supplied requirements, then determines configuration decisions for the analytics setup. Produces a normalized configuration object used by downstream subroutines. The privacy-context record is the authority for consent regions and Clarity; no user prompting occurs anywhere in this skill.

## When to Use

- After `prep/load-handoff` completes successfully
- Before making API calls or generating artifacts

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `privacy_context_path` | From load-handoff | Path to the confirmed privacy-context record |
| `privacy_context` | From load-handoff | Parsed privacy-context record |
| `analytics_requirements` | From load-handoff | Supplied requirements overlay (or null) |
| `google_ads` | From load-handoff | google_ads record (or null) |

## Process

### Step 0: Derive Goals and Effective Requirements

```
Goals always derive from conversion.md — there is no goals input.
(A supplied handoff `goals` key is retired; load-handoff halts
RETIRED_INPUT before this subroutine runs.)

IF analytics_requirements is NOT null:
  Log: "Applying supplied analytics_requirements overlay over the privacy-context record base"
ELSE:
  Log: "No analytics_requirements supplied; using the privacy-context record base"

EXECUTE Steps 0a-0c below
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

SET goals = derived_goals  # both paths: goals always derive from conversion.md
```

### Step 0c: Build Effective Requirements (Record + Overlay)

The privacy-context record is the base. A supplied `analytics_requirements` is a
presence-based overlay on recognized keys only; key presence wins, so explicit
`false` and `[]` values survive. Record-owned keys (`consent.regions`,
`providers.clarity`, `consent.ad_signals`) cannot be overridden: a differing supplied value is logged
as `HANDOFF_CONFLICT` and the record value wins — an intentional change amends
the record, not the handoff.

```yaml
# Record-derived base (privacy-context.yaml loaded by load-handoff)
SET analytics_requirements = {
  providers: {
    ga4: true,
    gtm: true,
    clarity: (privacy_context.clarity == "on")   # record authority, always boolean
  },
  consent: {
    regions: privacy_context.consent_scope.regions,  # record authority; explicit [] stays fail-closed
    ad_signals: (privacy_context.advertising == "on")  # record authority; absent advertising means off
  },
  spa_mode: false  # Framework default (MPA); analytics/apply-config writes the sink value
}

SET conflicts = []

IF an analytics_requirements overlay was supplied:
  overlay = supplied analytics_requirements
  SET recognized = [providers.ga4, providers.gtm, providers.clarity, clarity.project_id,
                    consent.required, consent.regions, consent.mode, consent.ad_signals,
                    container.type, events]
  FOR each key present in overlay:
    IF key not in recognized:
      Log: "Unrecognized analytics_requirements key dropped: {key}"
      CONTINUE
    IF key in [consent.regions, providers.clarity, consent.ad_signals] AND overlay.{key} != analytics_requirements.{key}:
      Log: "HANDOFF_CONFLICT: {key}: handoff={overlay.{key}} record={analytics_requirements.{key}} (record wins)"
      ADD "HANDOFF_CONFLICT: {key}: handoff={overlay.{key}} record={analytics_requirements.{key}} (record wins)" to conflicts
      CONTINUE   # record value wins; do not apply
    SET analytics_requirements.{key} = overlay.{key}   # presence check: explicit false and [] are kept

WRITE to deliverable_dir/inputs-derived.json (always, on both paths):
{
  "source_file": "/.spec/shared/business/goals/conversion.md",
  "raw_content": <extracted CTAs>,
  "derived_goals": goals,
  "derived_analytics_requirements": analytics_requirements,
  "privacy_context_path": privacy_context_path,
  "conflicts": conflicts
}

Log: "--- EFFECTIVE ANALYTICS_REQUIREMENTS ---"
Log: analytics_requirements as YAML
Log: "--- GOALS ---"
Log: goals as YAML
FOR each entry in conflicts:
  Log: entry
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

### Step 1b: Resolve Provider Configuration

Providers resolve before the consent computation so `providers.clarity` feeds
`clarity_risk`. Presence semantics: an absent key takes the record-derived base
value; an explicit `false` is kept (never `OR true`).

```yaml
providers:
  ga4: analytics_requirements.providers.ga4      # already presence-resolved in Step 0c
  gtm: analytics_requirements.providers.gtm      # already presence-resolved in Step 0c
  clarity: analytics_requirements.providers.clarity  # record authority; always boolean

clarity:
  project_id: analytics_requirements.clarity?.project_id

Log: "Providers: GA4={providers.ga4}, GTM={providers.gtm}, Clarity={providers.clarity}"
```

### Step 2: Resolve Consent Configuration

```yaml
# Regions are always resolved: consent_scope.regions from the privacy-context
# record is the base; an overlay value is a HANDOFF_CONFLICT (record wins).
# There is no signals read and no prompt — absent regions in the handoff no
# longer triggers a jurisdiction check.
consent_regions = analytics_requirements.consent.regions  # explicit [] stays fail-closed

IF any recognised overlay key was applied in Step 0c:
  jurisdiction_source = "overlay"
ELSE:
  jurisdiction_source = "record"

opt_in_regions = ["eu", "uk", "br"]
has_opt_in_region = consent_regions contains any opt_in_regions
regions_apply_to_all = consent_regions.length == 0
clarity_risk = providers.clarity == true
ad_tag_risk = analytics_requirements.ad_tags is truthy
            OR any providers key outside {ga4, gtm, clarity} is truthy
consent_required = (analytics_requirements.consent?.required OR false)
                 OR regions_apply_to_all OR has_opt_in_region
                 OR clarity_risk OR ad_tag_risk

# Determine consent mode
explicit_consent_mode = analytics_requirements.consent?.mode
# ad_signals does not make consent required. It adds the three ad signals to
# the offered scope: under mode "none" with default granted, all four signals
# are granted.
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

Log: "Consent: mode={consent_mode}, default={consent_default}, regions={consent_regions}, jurisdiction_source={jurisdiction_source}"  # jurisdiction_source is record|overlay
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

### Step 5: Provider Configuration

Resolved in Step 1b, ahead of the consent computation, so `providers.clarity`
can feed `clarity_risk` and the Clarity decision consumes an always-defined
boolean (`clarity_source: record`).

### Step 6: Validate Configuration

```
# Clarity requires GTM
IF providers.clarity == true AND container_type != "gtm":
  HALT: INVALID_CONFIG: Clarity requires GTM container. Set container.type to "gtm" or disable Clarity.

# GA4 is required
IF providers.ga4 == false:
  HALT: INVALID_CONFIG: GA4 is required. Cannot disable GA4.

# Importing GA4 key events into Google Ads needs the record's ad consent
IF google_ads?.method == "ga4_import" AND privacy_context.advertising != "on":
  HALT: ADS_CONSENT_MISSING: google_ads.method ga4_import imports GA4 key events into Google Ads, but {privacy_context_path} lacks advertising: on. Amend the privacy-context record, or set google_ads.method none with an operator source.

# Native Google Ads conversion tags send conversion data to Google Ads and need the record's ad consent
IF google_ads?.method == "native_tags" AND privacy_context.advertising != "on":
  HALT: ADS_CONSENT_MISSING: google_ads.method native_tags emits Google Ads conversion tags (conversion_id {google_ads.conversion_id}), but {privacy_context_path} lacks advertising: on. Amend the privacy-context record, or set google_ads.method none with an operator source.

# Native Google Ads conversion tags are emitted and applied inside the GTM container only
IF google_ads?.method == "native_tags" AND container_type != "gtm":
  HALT: INVALID_CONFIG: google_ads.method native_tags requires a gtm container (container.type gtm), got "{container_type}". Set container.type to "gtm", or set google_ads.method none with an operator source.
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
Regions: {consent_regions} (source: {jurisdiction_source})
SPA Mode: {spa_mode}
E-commerce: {has_ecommerce}
Custom Events: {custom_events.length}
Conflicts: {conflicts.length}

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
  ad_signals: {consent_ad_signals}

tracking:
  spa_mode: {spa_mode}
  spa_event: {spa_event}
  custom_events: {custom_events.length}

ecommerce:
  enabled: {has_ecommerce}

conflicts: {conflicts}
--- END CONFIG ---
```

## Output

Returns normalized configuration object:

| Field | Type | Description |
|-------|------|-------------|
| `container.type` | enum | "gtm" or "ga4-direct" |
| `providers.ga4` | boolean | GA4 enabled |
| `providers.gtm` | boolean | GTM enabled |
| `providers.clarity` | boolean | Clarity status; always defined (record-resolved) |
| `clarity.project_id` | string/undefined | Non-secret Clarity project ID; no empty default is synthesized |
| `consent.mode` | enum | none/external_cmp/simple_banner |
| `consent.default` | enum | "denied" when consent is required, "granted" only for confirmed opt-out-only/no-consent-required analytics |
| `consent.regions` | array | Regions requiring consent (record-confirmed) |
| `consent.ad_signals` | boolean | Record-owned flag from the record's `advertising` (on → true); true adds the three ad signals to the offered scope (granted by a `granted` default) |
| `tracking.spa_mode` | boolean | Framework default false; written by analytics/apply-config |
| `tracking.spa_event` | string | Event name for SPA nav |
| `tracking.custom_events` | array | Custom events to track |
| `ecommerce.enabled` | boolean | Has e-commerce goals |
| `goals` | array | Goal definitions derived from conversion.md |
| `jurisdiction_source` | enum | "record" or "overlay" |
| `conflicts` | array | HANDOFF_CONFLICT lines for record-overridden values |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_INPUT` | conversion.md missing (goals always derive) | `HALT: MISSING_INPUT: /.spec/shared/business/goals/conversion.md...` |
| `NO_GOALS_FOUND` | No CTAs extracted | `HALT: NO_GOALS_FOUND: ...` |
| `INVALID_CONFIG` | Clarity without GTM | `HALT: INVALID_CONFIG: Clarity requires GTM...` |
| `INVALID_CONFIG` | GA4 disabled | `HALT: INVALID_CONFIG: GA4 is required...` |
| `INVALID_CONFIG` | Consent required but mode "none" | `HALT: INVALID_CONFIG: consent mode "none" is not valid...` |
| `ADS_CONSENT_MISSING` | `google_ads.method` is `ga4_import` and the privacy-context record lacks `advertising: on` | `HALT: ADS_CONSENT_MISSING: google_ads.method ga4_import ...` |
| `ADS_CONSENT_MISSING` | `google_ads.method` is `native_tags` and the privacy-context record lacks `advertising: on` | `HALT: ADS_CONSENT_MISSING: google_ads.method native_tags ...` |
| `INVALID_CONFIG` | `google_ads.method` is `native_tags` and the container type is not `gtm` | `HALT: INVALID_CONFIG: google_ads.method native_tags requires a gtm container ...` |

## Validation

- [ ] Container type is valid (gtm or ga4-direct)
- [ ] Consent mode is valid enum
- [ ] Consent default is derived from the record-confirmed regions; no signals or prompt path exists
- [ ] Explicit `regions: []` stays consent-required and deny-first
- [ ] Opt-out-only no-banner analytics uses `default: granted`
- [ ] Overlay applied by key presence (explicit `false`/`[]` kept; unrecognized keys dropped)
- [ ] Record-owned keys (`consent.regions`, `providers.clarity`, `consent.ad_signals`) emit `HANDOFF_CONFLICT` on differing supplied values and keep the record value
- [ ] `inputs-derived.json` written on both supplied and derived paths with `privacy_context_path` and `conflicts[]`
- [ ] Clarity + GTM compatibility checked
- [ ] `google_ads.method` ga4_import only with the record's `advertising: on`
- [ ] `google_ads.method` native_tags only with the record's `advertising: on`
- [ ] `google_ads.method` native_tags only with a `gtm` container
- [ ] E-commerce detection complete
- [ ] All custom events have name and description
