---
name: arch-create-analytics-config
version: "3.3.0"
_schema_version: "3.0.1"
description: |
  Creates analytics configuration for websites with goal-based tracking.
  Configures operator-supplied GTM containers and GA4 properties via API (when credentials configured).
  Maps business goals to GA4 events and GTM triggers automatically.
  Defines dataLayer events, consent-mode defaults, and CSP hints for analytics domains.
  Supports Microsoft Clarity for heatmaps/session recording.
  Outputs analytics config artifacts and committed public-ID sink wiring for development skills.
  Plan mode previews; apply mode configures existing resources.
model: claude-sonnet-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash, WebSearch, WebFetch
output-type: artifact
workspace: architecture

context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch, WebFetch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff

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
      purpose: Consent mode patterns for GDPR/CCPA
    - path: libraries/spa-tracking.md
      purpose: SPA page view tracking patterns
    - path: libraries/goal-event-mapping.md
      purpose: Deterministic goal to GA4/GTM mapping

context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/consent-patterns.md
        - libraries/spa-tracking.md
        - libraries/goal-event-mapping.md
    subroutines:
      api/check-credentials:
        libraries: []
      api/fetch-docs:
        libraries: []
      api/gsc-site-check:
        libraries: []
      api/resolve-target:
        libraries: []
      api/workspace-resolver:
        libraries: []
      apply/declined-import:
        libraries:
          - libraries/goal-event-mapping.md
      apply/execute-api-sequence:
        libraries: []
      apply/execute-run:
        libraries:
          - libraries/goal-event-mapping.md
      apply/offer-import:
        libraries: []
      apply/offer-import-preflight:
        libraries: []
      apply/offer-import-verify:
        libraries: []
      decisions/clarity-decision:
        libraries: []
      decisions/container-type:
        libraries: []
      output/clarity-config:
        libraries: []
      output/security-hints:
        libraries: []
      output/write-deliverables:
        libraries:
          - libraries/consent-patterns.md
          - libraries/spa-tracking.md
          - libraries/goal-event-mapping.md
      planning/generate-desired-state:
        libraries:
          - libraries/goal-event-mapping.md
      planning/plan-summary:
        libraries: []
      prep/analyze-requirements:
        libraries:
          - libraries/consent-patterns.md
          - libraries/spa-tracking.md
      prep/load-handoff:
        libraries: []
      targeted/apply-change:
        libraries:
          - libraries/consent-patterns.md
          - libraries/spa-tracking.md
          - libraries/goal-event-mapping.md
inputs:
  required:
    - key: project_slug
      type: string
      description: "Project identifier (kebab-case)"
    - key: privacy_context_path
      type: path
      description: "Path to the confirmed privacy-context record (privacy-context.yaml); authority for consent regions and Clarity. A supplied goals key halts RETIRED_INPUT: [goals] — goals always derive from conversion.md"
  optional:
    - key: analytics_requirements
      type: object
      description: "Requirements overlay applied over the privacy-context record base (typed shape in kit/contracts.md; record-owned keys consent.regions and providers.clarity cannot be overridden)"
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

produces:
  - key: analytics_config_path
    description: "Analytics configuration YAML (GTM container, GA4 config, consent mode, custom events)"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml"
  - key: gtm_desired_state_path
    description: "GTM desired state JSON defining all triggers, tags, and variables"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/gtm-desired-state.json"
  - key: client_side_tracking_path
    description: "Client-side tracking implementation guide for tag deployment"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/client-side-tracking.md"
  - key: implementation_guide_path
    description: "Step-by-step analytics implementation guide for developers"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/implementation-guide.md"
  - key: outputs_path
    description: "JSON record of all created/updated analytics resources and API outputs"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/outputs.json"
  - key: inputs_derived_path
    description: "Derived analytics requirements JSON (always written; carries privacy_context_path and conflicts[])"
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/inputs-derived.json"
  - key: integrations_record_path
    description: "Shared integrations record carrying operator-confirmed GTM/GA4 public IDs and analytics decision (targeted route only)"
    output_path_pattern: "/.spec/shared/business/integrations/google-analytics.yaml"
    format: yaml
docs:
  - library: gtm
    query: container and tag API representation
    version_source: "literal:v2"
    subject: "Google Tag Manager — GTM tagmanager API v2"
  - library: ga4
    query: property and data stream admin API
    version_source: "literal:v1beta"
    subject: "Google Analytics 4 — GA4 Admin API v1beta"
routes:
  default:
    - prep/analyze-requirements
    - decisions/container-type
    - api/fetch-docs
    - planning/generate-desired-state
    - output/write-deliverables
  plan:
    - prep/analyze-requirements
    - decisions/container-type
    - api/fetch-docs
    - planning/generate-desired-state
    - output/write-deliverables
  preflight:
    - api/check-credentials
  execute:
    - apply/execute-run
  targeted:
    - targeted/apply-change
  offer-import-preflight:
    - apply/offer-import-preflight
  offer-import:
    - apply/offer-import
  offer-import-verify:
    - apply/offer-import-verify
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-create-analytics-config "$ARGUMENTS" --page 10`


# Analytics Config V3

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `api/check-credentials` | Applies the handoff's operator apply/decline election and validates that API credentials and the public target IDs are configured. | After analyzing requirements - Before any API calls | yes | mode, analytics_election, oauth, integrations, gsc | -- |
| `api/fetch-docs` | Retrieves relevant implementation documentation from external sources (via context7) to include in the implementation guide. | After decisions are made - Before desired-state generation | yes | container_type, tracking_spa_mode, consent_mode, fetched_docs, fetch_errors | -- |
| `api/gsc-site-check` | Verifies that a site is verified in Google Search Console and retrieves existing sitemap information. | After credentials check confirms GSC is configured - In apply mode only (plan mode skips API calls) | yes | gsc_site_url, site_verified, verification_status, permission_level, sitemaps_count | -- |
| `api/resolve-target` | Resolves the existing GTM container and GA4 property/stream, translating operator public IDs to canonical API paths. Apply only ever configures existing resources. | At the head of Phase 5 (apply) - Before workspace-resolver | yes | mode, api_mode, container_path, property_name, measurement_id | -- |
| `api/workspace-resolver` | Dynamically resolves the GTM workspace to use for creating triggers, tags, and variables. | After container is created/identified - Before creating triggers, tags, or variables | yes | container_path, mode, api_mode, workspace_id, workspace_path | -- |
| `apply/declined-import` | Rebuilds the desired state and serializes the manual console import on the declined GTM branch. | Only when `decision=declined` AND `container.type=gtm` - Called by `apply/execute-run` on the declined branch | yes | deliverable_dir, analytics_config_path, project_slug | gtm-container-import.json |
| `apply/execute-api-sequence` | Executes the full API sequence to create GTM resources and publish the container. | Only when `mode=apply` AND `api_mode=enabled` - After desired state is generated | yes | desired_state, workspace_path, container_path, property_name, created_resources | -- |
| `apply/execute-run` | Single receiving procedure for the execute route: reads the recorded apply branch and runs the elected arm, applying the desired-state guard then resolve-target, workspace-resolver and execute-api-sequence for apply-elected, or declined-import inline for declined. | Execute route entry - After the preflight recorded `analytics-apply-branch.json` | yes | deliverable_dir, analytics_config_path, project_slug, mode | outputs.json, gtm-container-import.json |
| `apply/offer-import` | Runs the operator Merge import checkpoint and collects the preview screenshot and after-export. | Landing offer-import execute step - After the before-export is saved | yes | deliverable_dir, offer_slug | preview_path, after_export_path |
| `apply/offer-import-preflight` | Records the offer-import branch decision, collects the operator-saved before-export, prepares the plan import inputs, and serializes the offer import. | Landing offer-import preflight step - Before the import checkpoint | yes | deliverable_dir, offer_slug, gtm_container_public_id | branch_artifact_path, before_export_path, plan_backup_path, import_path |
| `apply/offer-import-verify` | Runs the offer-import-verify gate over the operator import evidence and the live tracking check. | Landing offer-import verify step - After the import checkpoint | yes | deliverable_dir | verify_path, tracking_path |
| `decisions/clarity-decision` | Determines if Microsoft Clarity (heatmaps + session recording) should be enabled. | After `prep/analyze-requirements` completes - Before generating GTM configuration | yes | providers.clarity, container.type, clarity_enabled, clarity_source, requires_gtm_variable | -- |
| `decisions/container-type` | Determines the analytics container type and generates the container configuration. | After `prep/analyze-requirements` completes - Before generating analytics-config.yaml | yes | container.type, providers, container.public_id_sink.path, container.public_id_sink.key, container.load.strategy, container.load.inject | -- |
| `output/clarity-config` | Generates all Clarity-specific configuration elements when Microsoft Clarity is enabled. | Only when `clarity_enabled == true` - After Clarity decision is made | yes | clarity_enabled, clarity_source, config_yaml, gtm_tag, guide_section | -- |
| `output/security-hints` | Generates typed CSP contributions based on the analytics providers being used. | After all provider decisions are made - Before writing analytics-config.yaml | yes | container.type, clarity_enabled, providers, csp_contributions, csp_posture | -- |
| `output/write-deliverables` | Writes all output files to `deliverable_dir`. | After all processing is complete - After API execution (if apply mode) | yes | deliverable_dir, project_slug, mode, api_mode, config | -- |
| `planning/generate-desired-state` | Generates the `gtm-desired-state.json` file containing all GTM resources that will be created. | After goals are processed via `_shared/mapping/goal-to-gtm` - After Clarity decision is made | yes | goals, measurement_id, clarity_enabled, mode, project_slug | -- |
| `planning/plan-summary` | Generates a human-readable summary of what would be created in apply mode. | When `mode=plan` - After desired state is generated | yes | desired_state, config, clarity_enabled, goals, summary | -- |
| `prep/analyze-requirements` | Builds the effective requirements from the privacy-context record plus any supplied overlay and determines configuration decisions for the analytics setup. | After `prep/load-handoff` completes successfully - Before making API calls or generating artifacts | yes | analytics_requirements, privacy_context, privacy_context_path | Returns normalized configuration object: --- |
| `prep/load-handoff` | Parses the handoff JSON file, validates its schema, loads the privacy-context record, and extracts all inputs and output paths. | Always first step in skill execution - Dispatcher calls this before any other subroutine | yes | handoff_path, project_slug, privacy_context_path, client_name, website_url, timezone | Returns extracted handoff data for use by subsequent subroutines: --- |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing analytics artifact edits, including the integrations record. | A bounded analytics config, desired-state, tracking guide, implementation guide, outputs artifact, or integrations record change is requested. | yes | project_slug, ga4_measurement_id, ga4_property_id, gtm_container_public_id, analytics_decision | affected_files |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Purpose

Creates machine-readable analytics configuration with goal-based tracking. Build skills consume the output to implement tracking code.

**Key Features:**
- Goal-based tracking (23 goal types + custom escape hatch)
- Plan/Apply modes (preview vs execute)
- Microsoft Clarity support via GTM
- Deterministic goal → event mapping

## Input

See `kit/contracts.md` for full schema. Required: `project_slug`.

**Derivation behavior:** Goals always derive from `/.spec/shared/business/goals/conversion.md` (the `goals` handoff input is retired and halts `RETIRED_INPUT: [goals]`). The privacy-context record at `privacy_context_path` is the authority for consent regions (`consent_scope.regions`) and Clarity (`clarity: on|off`).
1. Loads the record (missing/unparseable/incomplete `HALT: MISSING_INPUT: [privacy_context_path]`)
2. Reads CTAs from `/.spec/shared/business/goals/conversion.md`
3. Maps plain-English goals to structured `goal_type` enum
4. Builds the effective `analytics_requirements`: record-derived base plus a presence-based overlay of any supplied requirements on recognized keys (record-owned keys log `HANDOFF_CONFLICT` and win)
5. Writes `inputs-derived.json` for audit trail (on both supplied and derived paths)

**Clarity behavior:** `providers.clarity` is always defined from the record; `decisions/clarity-decision.md` consumes it (`clarity_source: record`) and never prompts.

A supplied `analytics_requirements` overlays the record base — consent regions and Clarity stay record-owned; `[]` stays fail-closed and `[us]` only ever comes from the record.

## Output

See `kit/templates/` for artifact formats. Output to `deliverable_dir/`:
- `analytics-config.yaml` - Machine-readable config
- `gtm-desired-state.json` - GTM payloads
- `client-side-tracking.md` - Developer guide
- `implementation-guide.md` - Implementation patterns
- `outputs.json` - Applied IDs (apply mode only)
- `gtm-container-import.json` - Deterministic GTM import (declined apply-mode GTM branch with all required public values only)

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Process

### Phase 1: Load and Validate

```
Execute: subroutines/prep/load-handoff.md
  → project_slug, mode, privacy_context, analytics_requirements

Execute: subroutines/prep/analyze-requirements.md
  → container config, consent config, SPA config
```

### Phase 2: Make Decisions

```
Execute: subroutines/decisions/container-type.md
  → container.type, public_id_sink config

Execute: subroutines/decisions/clarity-decision.md
  → clarity_enabled (from the privacy-context record)
```

### Phase 3: Check API Access

```
Execute: subroutines/api/check-credentials.md
  → api_mode (enabled|disabled), decision (apply-elected|declined),
    plan_only_continue, integrations.ga4_measurement_id,
    gsc_configured, gsc_site_url

# check-credentials Step 4 applies the operator's analytics_election handoff
# input and is the sole raiser of the apply-elected-but-missing HALT
# (MISSING_CREDENTIALS, with the missing NAMES). A declined run is a
# deliberate "ship un-configured" branch: it returns decision="declined" /
# plan_only_continue=true and must not halt — it continues plan-only through
# Phase 5 (execute-api-sequence no-ops when api_mode="disabled") to
# analytics-apply-execute completion, where the analytics-apply-output gate
# reads decision="declined" and passes.
IF mode == "apply" AND api_mode == "disabled" AND decision != "declined":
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

Execute: subroutines/api/fetch-docs.md
  → fetched documentation

Execute: subroutines/planning/generate-desired-state.md
  # On the declined GTM branch, pass integrations.ga4_measurement_id and the
  # normalized clarity.project_id as the import fidelity inputs.
  → gtm-desired-state.json content

IF mode == "plan":
  Execute: subroutines/planning/plan-summary.md
  SKIP to Phase 6
```

### Phase 5: Apply (Apply Mode Only)

```
IF mode == "apply":
  Execute: subroutines/apply/execute-run.md
    inputs: deliverable_dir, analytics_config_path, project_slug, mode
    # reads {deliverable_dir}/analytics-apply-branch.json, then applies the
    # desired-state/branch measurement-id check before any credential or API step
    # apply-elected: runs resolve-target → workspace-resolver →
    #   execute-api-sequence inside the procedure, then writes outputs.json
    # target resolution uses operator-supplied existing resources only
    # declined: runs declined-import inside the same procedure (zero API calls)
```

### Phase 6: Generate Output

```
Execute: subroutines/output/security-hints.md
  → csp_contributions, csp_posture

IF clarity_enabled:
  Execute: subroutines/output/clarity-config.md
    → clarity config, GTM tag, guide section

Execute: subroutines/output/write-deliverables.md
  inputs include: decision, container.type
  → all files written to deliverable_dir
```

### Final: Write Log and Return

```
Write execution log to: handoff.outputs.log_path

RETURN:
DONE
Log: [log_path]
```

Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set.

## Validation Checklist

See `kit/contracts.md` for full checklist. Key items:
- [ ] Handoff loaded and validated
- [ ] Goals derived from conversion.md (no goals handoff input)
- [ ] privacy-context record loaded and applied (consent regions + Clarity)
- [ ] inputs-derived.json written
- [ ] Mode handled correctly (plan=no API, apply=API calls)
- [ ] Goals mapped via goal-event-mapping.md
- [ ] Trigger references resolve correctly
- [ ] Clarity resolved from the privacy-context record
- [ ] CSP hints complete
- [ ] No placeholder text in deliverables

## Quality Criteria

**Good:** Plan mode outputs desired state without mutations. Apply mode configures the declared resources. Consent default is region-derived. GTM is container (not ga4-direct).

**Bad:** Plan mode makes API calls. Mixed real/placeholder IDs. Consent default is `granted` for opt-in or unknown regions. Clarity fires without consent.

## Handoff Requirements

Build skill needs:
- `analytics-config.yaml` path
- `implementation-guide.md` path
- `mode` (plan vs apply)
- `api_mode` (API-created IDs vs user-provided public ID)
