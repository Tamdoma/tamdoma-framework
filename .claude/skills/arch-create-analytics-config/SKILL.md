---
name: arch-create-analytics-config
version: "3.1.0"
_schema_version: "3.0.0"
description: |
  Creates analytics configuration for websites with goal-based tracking.
  Creates GTM containers and GA4 properties via API (when credentials configured).
  Maps business goals to GA4 events and GTM triggers automatically.
  Defines dataLayer events, consent-mode defaults, and CSP hints for analytics domains.
  Supports Microsoft Clarity for heatmaps/session recording.
  Outputs analytics config artifacts and environment-variable wiring for development skills.
  Plan mode previews; apply mode creates resources.
model: sonnet
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: architecture

context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  config_schema: kit/config-schema.yaml
  goals_schema: kit/goals-schema.yaml
  templates: kit/templates/
  gtm_templates: kit/gtm-templates/

libraries:
  required:
    - path: libraries/consent-patterns.md
      default_load: true
      purpose: Consent mode patterns for GDPR/CCPA
    - path: libraries/spa-tracking.md
      default_load: true
      purpose: SPA page view tracking patterns
    - path: libraries/goal-event-mapping.md
      default_load: true
      purpose: Deterministic goal to GA4/GTM mapping

context_loading:
  mode: legacy_full
inputs:
  required:
    - key: project_slug
      type: string
      description: "Project identifier (kebab-case)"
  optional:
    - key: analytics_requirements
      type: object
      description: "Override derived requirements (skips derivation if provided)"
    - key: goals
      type: array
      description: "Structured goals (if not provided, derived from conversion.md)"
    - key: client_name
      type: string
      description: "Display name for GTM/GA4"
    - key: website_url
      type: string
      description: "Website URL for GA4 data stream"
    - key: timezone
      type: string
      description: "GA4 property timezone"
    - key: mode
      type: enum
      values: [plan, apply]
      default: plan
    - key: ecommerce_platform
      type: enum
      values: [shopify, woocommerce, magento, bigcommerce, custom]
      default: custom
    - key: subroutine
      type: string
      description: "Dispatcher target for partial execution"

produces:
  - key: analytics_config_path
    description: "Analytics configuration YAML (GTM container, GA4 config, consent mode, custom events)"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project_slug]/analytics-config.yaml"
  - key: gtm_desired_state_path
    description: "GTM desired state JSON defining all triggers, tags, and variables"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project_slug]/gtm-desired-state.json"
  - key: client_side_tracking_path
    description: "Client-side tracking implementation guide for tag deployment"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project_slug]/client-side-tracking.md"
  - key: implementation_guide_path
    description: "Step-by-step analytics implementation guide for developers"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project_slug]/implementation-guide.md"
  - key: outputs_path
    description: "JSON record of all created/updated analytics resources and API outputs"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project_slug]/outputs.json"
  - key: inputs_derived_path
    description: "Derived analytics requirements JSON (generated when not provided in handoff)"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project_slug]/inputs-derived.json"
    conditional: "Only when analytics_requirements derived (not provided in handoff)"
---

# Analytics Config V3

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `prep/load-handoff` | Parse and validate handoff JSON |
| `prep/analyze-requirements` | Extract container, consent, SPA config |
| `decisions/clarity-decision` | Interactive Clarity prompt |
| `decisions/container-type` | Determine GTM vs GA4-direct |
| `api/check-credentials` | Validate OAuth and integrations config |
| `api/gsc-site-check` | Verify GSC site status (optional) |
| `api/workspace-resolver` | Resolve GTM workspace dynamically |
| `api/fetch-docs` | Fetch implementation docs via context7 |
| `planning/generate-desired-state` | Build gtm-desired-state.json |
| `planning/plan-summary` | Human-readable plan output |
| `apply/execute-api-sequence` | Variables→Triggers→Tags→Conversions→Publish |
| `output/security-hints` | Generate CSP hints |
| `output/clarity-config` | Clarity-specific config |
| `output/write-deliverables` | Write all output files |

**Dispatcher:** When invoked with `subroutine: [partition]/[name]`, execute `subroutines/[partition]/[name].md` directly.

## Purpose

Creates machine-readable analytics configuration with goal-based tracking. Build skills consume the output to implement tracking code.

**Key Features:**
- Goal-based tracking (23 goal types + custom escape hatch)
- Plan/Apply modes (preview vs execute)
- Microsoft Clarity support via GTM
- Deterministic goal → event mapping

## Input

See `kit/contracts.md` for full schema. Required: `project_slug`.

**Derivation behavior:** When `analytics_requirements` is not provided:
1. Reads CTAs from `/.spec/shared/business/goals/conversion.md`
2. Maps plain-English goals to structured `goal_type` enum
3. Prompts user for consent region (banner required + regions)
4. Builds `analytics_requirements` internally (GA4+GTM defaults, consent, SPA mode)
5. Writes `inputs-derived.json` for audit trail

**Clarity behavior:** If `providers.clarity` is `undefined`/missing, `decisions/clarity-decision.md` prompts the user after container type is known.

Explicit `analytics_requirements` in handoff skips derivation (override mode).

## Output

See `kit/templates/` for artifact formats. Output to `deliverable_dir/`:
- `analytics-config.yaml` - Machine-readable config
- `gtm-desired-state.json` - GTM payloads
- `client-side-tracking.md` - Developer guide
- `implementation-guide.md` - Implementation patterns
- `outputs.json` - Applied IDs (apply mode only)

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

## Process

### Phase 1: Load and Validate

```
Execute: subroutines/prep/load-handoff.md
  → project_slug, mode, goals, analytics_requirements

Execute: subroutines/prep/analyze-requirements.md
  → container config, consent config, SPA config
```

### Phase 2: Make Decisions

```
Execute: subroutines/decisions/container-type.md
  → container.type, public_env config

Execute: subroutines/decisions/clarity-decision.md
  → clarity_enabled (may prompt user)
```

### Phase 3: Check API Access

```
Execute: subroutines/api/check-credentials.md
  → api_mode (enabled|disabled), gsc_configured, gsc_site_url

IF mode == "apply" AND api_mode == "disabled":
  HALT: MISSING_CREDENTIALS
```

### Phase 3b: GSC Site Verification (Optional)

```
IF mode == "apply" AND gsc_configured AND api_mode == "enabled":
  Execute: subroutines/api/gsc-site-check.md
    → site_verified, sitemaps
ELSE IF gsc_configured:
  Log: "GSC: Skipping (plan mode or API disabled)"
ELSE:
  Log: "GSC: Skipping (not configured)"
```

**Note:** GSC verification is optional, non-blocking, and only runs in apply mode. Analytics config works without it.

### Phase 4: Plan (Both Modes)

```
Invoke: _shared/mapping/goal-to-gtm
  → triggers[], tags[], conversions[], variables[]

Execute: subroutines/planning/generate-desired-state.md
  → gtm-desired-state.json content

IF mode == "plan":
  Execute: subroutines/planning/plan-summary.md
  SKIP to Phase 6
```

### Phase 5: Apply (Apply Mode Only)

```
IF mode == "apply":
  Invoke: _shared/connectors/gtm-api (create container)
  Invoke: _shared/connectors/ga4-admin-api (create property)

  Execute: subroutines/api/workspace-resolver.md
    → workspace_path

  Execute: subroutines/apply/execute-api-sequence.md
    → created_resources, published_version
```

### Phase 6: Generate Output

```
Execute: subroutines/output/security-hints.md
  → csp_hints

IF clarity_enabled:
  Execute: subroutines/output/clarity-config.md
    → clarity config, GTM tag, guide section

Execute: subroutines/api/fetch-docs.md
  → fetched documentation

Execute: subroutines/output/write-deliverables.md
  → all files written to deliverable_dir
```

### Final: Write Log and Return

```
Write execution log to: handoff.outputs.log_path

RETURN:
DONE
Log: [log_path]
```

## Validation Checklist

See `kit/contracts.md` for full checklist. Key items:
- [ ] Handoff loaded and validated
- [ ] If analytics_requirements missing: derived from conversion.md
- [ ] If derived: inputs-derived.json written
- [ ] Mode handled correctly (plan=no API, apply=API calls)
- [ ] Goals mapped via goal-event-mapping.md
- [ ] Trigger references resolve correctly
- [ ] Clarity prompted if not in handoff
- [ ] CSP hints complete
- [ ] No placeholder text in deliverables

## Quality Criteria

**Good:** Plan mode outputs desired state without mutations. Apply mode creates all resources. Consent default is `denied`. GTM is container (not ga4-direct).

**Bad:** Plan mode makes API calls. Mixed real/placeholder IDs. Consent default is `granted`. Clarity fires without consent.

## Handoff Requirements

Build skill needs:
- `analytics-config.yaml` path
- `implementation-guide.md` path
- `mode` (plan vs apply)
- `api_mode` (real IDs vs env vars)
