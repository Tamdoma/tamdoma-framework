# Browser Packs

Browser packs are named, reusable browser workflows that blueprint phases
can invoke by id. Each pack is a flat ordered list of `blepsis`
operations — no conditionals, loops, retry, or template-string DSL. Packs
are leaf-level recipes, not first-class framework entities.

## Layout

One directory per pack under this folder:

```
.claude/browser-packs/
  <pack-id>/
    pack.yaml     # manifest (required)
    pack.md       # prose doc (required)
```

`<pack-id>` must match `^[a-z][a-z0-9-]*$` and must equal the `id` field
inside the manifest.

## Contracts

- Manifest schema: `.claude/schemas/browser-pack.schema.yaml`
- Registry module: `.claude/hooks/infrastructure/pack-registry.ts`
- Invocation subroutine: `.claude/skills/_shared/subroutines/invoke/browser-pack.md`
- Blueprint phase field: `browser_packs:` in the phase item (see
  `.claude/schemas/blueprint.schema.yaml`; additive, no version bump)

## Docs

- Operator reference: `.claude/docs/browser-packs.md`
- Workspace-local overlays: `.claude/docs/browser-project-overlays.md`
- Authoring guide: `.claude/docs/browser-pack-authoring.md`
- Candidate inventory: `.claude/docs/browser-pack-candidates.md`

## Verification

The framework repository's full verify run validates every `pack.yaml` under this folder
and resolves every `browser_packs:` blueprint reference.
