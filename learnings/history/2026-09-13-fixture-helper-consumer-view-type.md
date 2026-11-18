# Fixture helper override typed as the consumer view, not the boundary shape

Date: 2026-09-13
Leaf: network-config-load-gate

## Case

`satelliteConfigFixture`'s `sites` override is typed `SatelliteNetworkConfig['sites']` — `Array<{ site_id: string; target_city: string }>`, the consumer view. The plan and callers pass schema-complete site objects (`site_type`, `working_title`, `persona_angle`, `target_keywords`, `domain`), which the type rejects as excess properties.

## Evidence

- `.claude/hooks/tests/harness/satellite-config-fixture.ts` — `sites?: SatelliteNetworkConfig['sites']`.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — passes a full schema site literal to that override.
- `tsconfig.hooks.json` excludes `.claude/**/tests/**`, so the excess-property error never surfaces; the only typechecked caller (`test-satellite-network-blueprint.ts`) does not pass `sites`.

## Learning

A fixture helper whose override types come from the consumer interface under-models the boundary schema the fixture must satisfy. Type fixture inputs against the schema shape (or a permissive record), not the narrowed consumer view — and remember test files may sit outside the typecheck surface, so the mismatch stays silent until a typechecked caller trips it.
Applied 2026-11-18 by tsconfig.hooks.json: hook tests compile under hooks:typecheck
