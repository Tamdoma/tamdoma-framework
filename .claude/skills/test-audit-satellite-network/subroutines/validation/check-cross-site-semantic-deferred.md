---
name: validation/check-cross-site-semantic-deferred
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: Emit per-site semantic payload data.
---

# Subroutine: validation/check-cross-site-semantic-deferred

## Purpose

Write deterministic paragraph vectors for later network pairwise comparison.

## Inputs

- `dist/**/*.html`
- `embedding_provider`
- `embedding_model_id`

## Steps

1. Run `scripts/check-cross-site-semantic-deferred.ts` with the handoff path.
2. Normalize paragraph text.
3. Emit fixed-precision vectors and vector hashes into the per-site payload.

## Outputs

- `per-site-comparison-payload.json` semantic entries.

## Halt Conditions

- `EMBEDDING_PROVIDER_UNREACHABLE`
- `EMBEDDING_PROVIDER_DRIFT`
- `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`
