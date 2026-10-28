---
name: targeted/apply-change
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Focused modification to existing analytics configuration artifacts without running the full plan/apply analytics pipeline.
inputs:
  required:
    - key: project_slug
      type: string
      description: "Analytics project identifier"
  optional:
    - key: ga4_measurement_id
      type: string
      description: "Operator-confirmed GA4 measurement ID (G-...) written to the record's ga4.measurement_id"
    - key: ga4_property_id
      type: string
      description: "Operator-confirmed GA4 property ID written to the record's ga4.property_id"
    - key: gtm_container_public_id
      type: string
      description: "Operator-confirmed GTM container public ID (GTM-...) written to the record's gtm.container_public_id"
    - key: analytics_decision
      type: string
      description: "Operator-confirmed analytics decision text written verbatim to the record's top-level decision field"
outputs:
  - key: affected_files
    type: array
    description: "Modified analytics artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load `libraries/consent-patterns.md`, `libraries/spa-tracking.md`, and `libraries/goal-event-mapping.md`.
- Read `_principles/principles-arch.md` before editing analytics artifacts.
- Keep the edit inside existing analytics config, desired-state JSON, tracking guide, implementation guide, outputs, derived-input artifacts, or the integrations record.
- The existing integrations record `/.spec/shared/business/integrations/google-analytics.yaml` is editable only for operator-confirmed handoff inputs: `ga4_measurement_id` writes `ga4.measurement_id`, `ga4_property_id` writes `ga4.property_id`, `gtm_container_public_id` writes `gtm.container_public_id`, and `analytics_decision` writes the top-level `decision` field verbatim. Read the existing record, change only the named fields, and keep every other value untouched.
- Validate each supplied public ID with the same rules `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` uses from `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js`: `GTM_ID_PATTERN` for `gtm_container_public_id`, `GA4_ID_PATTERN` for `ga4_measurement_id`, no denylisted value; `ga4_property_id` a non-empty string. Refuse a supplied value that fails; never edit a field its input did not carry.
- Preserve plan/apply boundaries; run no live API calls from this targeted wrapper.
