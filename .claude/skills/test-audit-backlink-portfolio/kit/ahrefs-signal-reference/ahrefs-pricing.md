---
source_type: vendor_documentation
citation_key: ahrefs-pricing
title: "API v3 unit consumption"
publisher: "Ahrefs"
citation_string: "Ahrefs, API v3 unit consumption, retrieved 2026-06-10"
source_url: "https://docs.ahrefs.com/en/api/docs/limits-consumption"
retrieved: 2026-06-10
binds_to_subroutines:
  - phases/whole-skill-setup
  - prep/ahrefs-credentials-doctor
  - data/ahrefs-backlinks-pull
  - data/ahrefs-anchors-pull
  - data/ahrefs-referring-domains-pull
  - data/ahrefs-competitor-pull
---

## Mechanism summary

Ahrefs API v3 request cost is bounded by a 50-unit request floor and a row cost formula: selected, filtered, and ordered fields contribute to per-row units, then the request costs the larger of the floor or row count times per-row units. The executable source for this skill's caps, select sets, and projection arithmetic is `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-cost.ts`.

## Detection-pattern hooks

- [grounded] hook_id=ahrefs-cost-floor -> phases/whole-skill-setup: use 50 units as the request floor for projected-cost preflight.
- [grounded] hook_id=ahrefs-field-costs -> data/ahrefs-backlinks-pull: keep expensive fields out of competitor pulls unless a downstream contract requires them.
- [interpretive] hook_id=ahrefs-free-target-calibration -> phases/whole-skill-setup: use free-target requests only to calibrate profile estimates, never as the preflight gate.

## Caveats

The projection is conservative and config-based. It prices the full bounded run before paid pulls begin; actual cost is reconciled later from Ahrefs response headers. Cached responses, account row limits, and future Ahrefs pricing changes can make actuals differ from projection.

## Citation string

Ahrefs, API v3 unit consumption, retrieved 2026-06-10

## Source

Ahrefs API v3 limits consumption documentation: https://docs.ahrefs.com/en/api/docs/limits-consumption
