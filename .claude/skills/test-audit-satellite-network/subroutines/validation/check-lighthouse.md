---
name: validation/check-lighthouse
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Validate Lighthouse page-kind sample floors.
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

# Subroutine: validation/check-lighthouse

## Purpose

Confirm every sampled page meets configured Lighthouse category floors.

## Inputs

- `07-build/dist/**/*.html`
- `lighthouse_floors`
- `lighthouse_sample_size_per_site`

## Steps

1. Run `scripts/check-lighthouse.ts` with the handoff path.
2. Select home, one page per page kind, and deterministic extras up to `lighthouse_sample_size_per_site`, which acts as a minimum and never drops a required page kind.
3. Use recorded Lighthouse JSON in test mode or real Lighthouse in integration mode.
4. A live run repeats a page while no run meets every applicable floor, up to three runs; categories are never combined across runs, `pages[].scores` records the passing run's (or last run's) scores and `pages[].runs` every run in order.
5. A page fails `LIGHTHOUSE_FLOOR_FAILED` only when none of its runs passes, naming every run's missed floors.
6. A page the sitemap flags `noindex` is exempt from the seo floor only when it renders the robots noindex meta; every other floor still applies.

## Outputs

- Lighthouse sample evidence in the audit report.

## Halt Conditions

- `LIGHTHOUSE_SAMPLE_DRIFT`
- `LIGHTHOUSE_FLOOR_FAILED`
- `LIGHTHOUSE_NOINDEX_META_MISSING`
- `LIGHTHOUSE_VERSION_MISMATCH`
- `LIGHTHOUSE_RUN_FAILED`
