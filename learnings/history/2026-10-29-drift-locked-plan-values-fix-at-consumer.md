# Plan values that a drift lock protects can only be fixed at their consumer

## Case

Two framework reports (Tamdoma/tamdoma-framework#478, #487, 2026-10-29) asked for wrong values in stored planning artifacts to be corrected: a slug-derived page title ("Contactus") in `03-ia/sitemap.json`, and unfilled `content-weaver:` slot markers in `02-schema/schema.json`. The first proposed fixes changed the planner (title source, template fields) and relied on "rerun the planner" to repair existing networks.

## Evidence

- `arch-plan-satellite-network/scripts/network-plan.ts` `checkDrift` halts `PLAN_DRIFT` when any recorded sitemap or schema page entry changes on an update replan; `network-plan.test.ts` pins that recorded titles survive.
- So a template or title-source change breaks every update replan, and no replan can repair a stored value.
- Renderers from `PACKAGE_MIN_RENDERER` 1.12.0 render package sites only (`site-dist.ts` `runPipeline`, `render-sites.ts`), so a renderer-side fix reaches package sites only.
- Chart: issues/chart/satellite-content-output/forks/reader-output.md, Corrections 1 and 2.

## Learning

Before picking a fix for a value stored in a planning artifact, check whether the planner's drift lock lets that value change, and which renderer line the affected sites can reach. When the value is locked, fix it where it is consumed, or state that existing networks stay as they are. "Replan to repair" holds only for values the drift check allows to change.
