---
name: validation/check-rendered-contrast
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Verify semantic contrast carriers and sampled rendered text against WCAG AA.
---

# Subroutine: validation/check-rendered-contrast

## Purpose

Validate every built page's semantic surface/foreground carrier, then evaluate the shared deterministic page sample through browser-core text-style evidence for every declared scheme.

## Inputs

- `site_root/07-build/dist/`
- `site_root/05-design-system/tokens.yaml`
- `network_config.lighthouse_sample_size_per_site`
- Optional `handoff.inputs.contrast_recorded_output` for deterministic fixtures

## Output

A `check-rendered-contrast` readiness row with route, scheme, selector, color, ratio, and unresolved-background evidence when the check fails.

## Halt Conditions

- `CONTRAST_BELOW_AA`
- `CONTRAST_BACKGROUND_UNRESOLVED`
- `CONTRAST_DARK_SCHEME_INVALID`
- `CONTRAST_SAMPLE_DRIFT`
