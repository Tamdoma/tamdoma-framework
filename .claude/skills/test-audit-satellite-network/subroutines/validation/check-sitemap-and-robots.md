---
name: validation/check-sitemap-and-robots
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate sitemap and robots outputs.
inputs:
  required:
  - key: site_root
    type: path
    description: Site artifact root.
  - key: network_config_path
    type: path
    description: Satellite network configuration JSON path.
  optional: []
  variants: []
---

# Subroutine: validation/check-sitemap-and-robots

## Purpose

Confirm sitemap and robots outputs exist and sitemap dates fit the configured band.

## Inputs

- `07-build/dist/sitemap.xml`
- `07-build/dist/robots.txt`
- `sitemap_lastmod_band_days_min`
- `sitemap_lastmod_band_days_max`

## Steps

1. Run `scripts/check-sitemap-and-robots.ts` with the handoff path.
2. Parse sitemap lastmod entries.
3. Halt when required files are missing or dates cluster outside the band.

## Outputs

- Sitemap and robots evidence in the audit report.

## Halt Conditions

- `SITEMAP_OR_ROBOTS_INVALID`
- `MISSING_INPUTS`
