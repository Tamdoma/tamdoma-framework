---
name: validation/check-rendered-contrast
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Verify semantic contrast carriers and sampled rendered text against WCAG AA.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional:
  - key: contrast_recorded_output
    type: path
    description: Recorded contrast output path.
  variants: []
---

# Subroutine: validation/check-rendered-contrast

## Purpose

Validate every built page's semantic surface/foreground carrier, then evaluate the shared deterministic page sample through blepsis text-style evidence for every declared scheme.

## Inputs

- `site_root/07-build/dist/`
- `site_root/05-design-system/tokens.yaml`
- `network_config.lighthouse_sample_size_per_site`
- Optional `handoff.inputs.contrast_recorded_output` for deterministic fixtures

## Output

A `check-rendered-contrast` readiness row with route, scheme, selector, color and ratio when the check fails. Text the audit cannot measure (gradient, image, opacity or blend over it) never fails the check; the pass row lists it under `unmeasured`.

## Halt Conditions

- `CONTRAST_BELOW_AA`
- `CONTRAST_BACKGROUND_UNRESOLVED`
- `CONTRAST_DARK_SCHEME_INVALID`
- `CONTRAST_SAMPLE_DRIFT`
