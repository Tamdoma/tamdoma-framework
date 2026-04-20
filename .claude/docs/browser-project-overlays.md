# Browser Project Overlays

Project overlays let one workspace keep browser automation state that is
too local to promote into the global browser-pack registry. This issue
ships the contracts and path acceptance for that workspace-local layer.
It does not ship recipe invocation or override runtime merge.

## Four Concepts

- Global pack: reusable browser workflow published under
  `.claude/browser-packs/` for use across projects.
- Project recipe: workspace-local browser workflow stored under
  `.spec/workspaces/<workspace>/browser-automation/recipes/`.
- Dry run: one captured execution stored under
  `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/`.
- Override: workspace-local input-default overlay for a registered pack,
  stored under
  `.spec/workspaces/<workspace>/browser-automation/overrides/`.

## Residency Tree

```text
.spec/workspaces/<workspace>/browser-automation/
  recipes/
    <recipe-id>/
      recipe.yaml
      recipe.md
  overrides/
    <pack-id>.yaml
  runs/
    <run-id>/
      manifest.json
      log.md
      artifacts/
```

The canonical home is always inside the active workspace runtime root.
There is no shared executable browser tier under `/.spec/shared/`.

## Recipe Contract

Project recipes use the same `inputs`, `ops`, and `outputs` contract as
global packs, but they intentionally omit `id` and `version`.

Promotion from recipe to pack is mechanical at the schema layer:

1. Add `id`.
2. Add `version`.
3. Strip any workspace-only defaults or metadata.
4. Re-validate against
   [`.claude/schemas/browser-pack.schema.yaml`](../schemas/browser-pack.schema.yaml).

Recipes may optionally carry `forked_from: <pack-id>@<version>` to mark
global-pack lineage.

## Override Contract

This issue supports `inputs:` overrides only.

That means an override may:

- target one registered `pack_id`
- set workspace-local default values for declared pack inputs

That also means an override may not:

- replace or edit `ops`
- override selectors
- rename outputs

Selector overrides and output renames are deferred until the
invocation-owning follow-on issue defines a real runtime merge surface.

## Dry-Run Manifest Contract

Each run directory may store a `manifest.json` with:

- `workspace`
- `phase`
- `pack_id` or `recipe_id`
- `inputs`
- `ops`
- `outputs`
- `started_at`
- `ended_at`

The `ops` entries reuse the same flat browser-op contract as browser
packs and recipes.

## Promotion Bars

There are two promotion bars:

1. Dry run -> project recipe: framework-checkable within one project.
   If a run stabilizes into a reusable local workflow, authors can lift
   it into a recipe and validate it mechanically.
2. Project recipe -> global pack: operator or agent judgment across
   checkouts. The framework does not auto-detect this promotion.

## Explicitly Deferred

This issue does not deliver:

- override runtime merge
- project-recipe invocation wiring
- any new `browser_recipes:` blueprint phase field
- resolver precedence between project recipes and global packs
- selector overrides
- output renames
- a capture subroutine or run-manifest writer
- runs retention enforcement
