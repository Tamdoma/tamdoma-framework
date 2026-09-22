# Layout plan fate

## Question
Q1 Is `layout-plan.json` wired end to end (blueprint phase, design-system pool, build resolver from `section_id`/`variant` to components) or retired from the writer, the audit and the blueprint?

### Carries
None.

## Findings
(A 2026-09-22, better-than-training) Producer in no blueprint (`satellite-network.md:9-90`, `phase-input-map.json`). No consumer in `dev-build-astro` (grep 0). No pool (`.claude/shared/design-systems/` absent). A pool pick conflicts with the existing `per-site-design-system` phase, which already writes `05-design-system/tokens.yaml` per site. Catalogs are one catalog copied four times. The picker's variance gate (`LAYOUT_VARIANCE_FLOOR_NOT_MET`) is the only structural-variance enforcement; the audit's `dom_structural_similarity` (`audit-core.ts:1299`) only detects byte-identical tag sequences. Wiring cost: a phase, a pool per niche, a catalog per niche or a niche-agnostic catalog, and a resolver plus page-assembly path in `dev-build-astro` that today orders sections from writer headings and composition maps.

## Taken
Q1 "1a" (2026-09-22): retire the layout plan. `write-satellite-content` drops `layout_plan_path` from required inputs, subroutine manifests and front matter (`page-frontmatter.schema.json:13`, `per-site-dispatch.ts:72`); `test-audit-satellite-network` drops its `check-lighthouse` layout-plan input; `design-pick-from-pool` leaves the blueprint surface (its section catalogs, industry enum and design-system pool go with it). The operator accepts that the picker's structural-variance gate is gone until something replaces it; the audit's byte-identical check stays as is. Foreclosed: wiring a phase, pool, catalogs and build resolver.

## Leaf review merge (2026-09-22)
B's D2 and D3 accepted: the retirement leaf's edits inside `write-satellite-content/` are removals only, the combined required-input list after all open leaves is recorded in both designs with rebase order, and the preflight evidence is a `validateHandoffSchema` test plus one recorded real preflight invocation, never the dispatcher's substring check.
