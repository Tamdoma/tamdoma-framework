---
name: design-pick-from-pool
description: |
  Selects one design system per satellite-network site from a shared industry pool with hash-seeded no-repeat selection. Emits chosen-ds.json with token snapshot hashes and layout-plan.json with deterministic per-page section variance. Supports POOL.md manifest mode and hand-curated tokens.yaml pools, mode-locked with loud halts for drift, incompleteness, and variance-floor failures.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: seo
output_scope: workspace
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Per-site 05-design-system output directory."
    - key: industry
      type: string
      description: "Industry slug under .claude/shared/design-systems/."
    - key: persona
      type: object
      description: "Persona object with stable id."
    - key: anatomy
      type: object
      description: "Leaf 4 anatomy object with site_id and pages[]."
    - key: ledger
      type: object
      description: "Satellite-network ledger, read-only."
    - key: network_config
      type: object
      description: "Network config with picker fields normalized at boundary."
    - key: picked_at
      type: string
      description: "Deterministic timestamp for chosen-ds.json."
  optional:
    - key: subroutines
      type: array
      description: "Optional ordered subroutine targets to execute exactly."
kit:
  quickref: kit/quickref.md
  pool-curation-quickref: kit/pool-curation-quickref.md
parallelizable: false
sequential_only: true
routes:
  default:
    - discovery/dry-run-pool-check/SKILL
    - targeted/regenerate-layout-only/SKILL
  dry-run-pool-check:
    - discovery/dry-run-pool-check/SKILL
  regenerate-layout-only:
    - targeted/regenerate-layout-only/SKILL
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-pick-from-pool "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Pick Design System From Pool

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `targeted/regenerate-layout-only` | Rebuild only `layout-plan.json` while preserving the existing chosen DS. | Leaf 4 anatomy changed after DS pick. | yes | chosen-ds.json, anatomy, ledger, config | layout-plan.json |
| `discovery/dry-run-pool-check` | Report pool size, available size, and exhaustion risk with no side effects. | Orchestrator preflight before per-site work. | yes | industry, ledger, target_site_count, config | `{pool_size, available_size, would_exhaust}` |

## Dispatch

Run handoff validation before dispatch. When `handoff.subroutines` is non-empty, execute the listed targets in order with no substitution. When omitted or empty, run the full pick-and-layout path: read the pool, select one design system, write `chosen-ds.json`, read the section catalog, generate `layout-plan.json`, and validate both artifacts against the shipped schemas.

## Contract

The picker is pure selection plus layout planning. It never generates a design system, never rewrites the network ledger, never accepts DS drift, and never computes `_picked_at` from wall-clock time. `_picked_at` is supplied by `handoff.inputs.picked_at` or preserved from an existing valid `chosen-ds.json`; otherwise the picker halts `PICKED_AT_REQUIRED`.

Pool discovery is mode-locked. If `POOL.md` exists, exactly one machine-readable block is allowed: YAML frontmatter or fenced JSON. Both forms in one file halt `POOL_MANIFEST_AMBIGUOUS_FORMAT`; a present but unparseable block halts `POOL_MANIFEST_PARSE_FAILED`. If `POOL.md` is absent, the picker uses hand-curated mode and discovers `tokens.yaml` files under `.claude/shared/design-systems/<industry>/*/`.

Layout variance is hash-seeded and byte-deterministic. Under `reuse_with_variance`, missing prior same-DS per-page hashes halt `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`; retry-budget exhaustion halts `LAYOUT_VARIANCE_FLOOR_NOT_MET`.

## Output

- `05-design-system/chosen-ds.json`
- `05-design-system/layout-plan.json`

Both outputs validate against `schemas/chosen-ds.schema.json` and `schemas/layout-plan.schema.json`.

