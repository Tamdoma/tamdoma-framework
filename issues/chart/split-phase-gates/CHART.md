# Chart: split-phase-gates

## Destination
Each dev-build-astro verification gate is bound to dev-build-astro route names, runs on every build-producing route including direct mode, and is excluded on source-only routes. The deferred architecture, sitemap, consent and schema gates turn on, and internal form HALTs become functional checks.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `split-phase-gates` (sources #172):
  - `gate-route-binding`, blocked-by workflow-point-repairs `offer-prep-route`, `apply-change-routes`, verifier-boundaries `dist-root-binding`
  - `deferred-gates-enable`, blocked-by `gate-route-binding`, verifier-boundaries `dist-root-binding`, `schema-machine-plan`, `verifier-function-repairs`
  - `internal-gate-function`, blocked-by none

## Forks taken
- [Gate phase binding](forks/gate-binding.md): gates bound to dev-build-astro route names (2a).

## Open forks
None.

## Fog
None.

## Off route
- #160 delivered by 5f1a69f5e, 82c250dd6, e9e8fa5df; GitHub closed 2026-10-06.
- #168 delivered by b578a9b98, fcde509be, b3317688e; GitHub closed 2026-10-06. Stale text remains at local-business-website.md:1642 (A).
Handed off 2026-10-07
