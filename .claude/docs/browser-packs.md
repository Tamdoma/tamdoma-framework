# Browser Packs

Browser packs are named, reusable browser workflows that blueprints
reference by id. Each pack is a flat ordered list of `browser-core`
operations wrapped behind a stable input/output contract. Packs are
leaf-level recipes — not first-class framework entities like skills or
blueprints.

## Why packs exist

Before packs, reusable browser recipes lived as ad-hoc subroutines
under individual skills. Several skills accumulated near-duplicate
copies of the same browser-capture workflow. Packs give those recipes
one home and one contract:

- **One id per recipe.** Blueprints name the recipe, not the script.
- **No second orchestrator.** A pack is a flat list of existing
  `browser-core` operations; there is no new runtime, no DSL, no
  conditional/loop/retry layer.
- **No content in the blueprint.** Blueprints keep their frontmatter
  compact by referencing pack ids instead of inlining scripts.

## Where packs live

```
.claude/browser-packs/
  <pack-id>/
    pack.yaml     # manifest (required)
    pack.md       # prose doc (required)
```

The directory name, the `id` field inside `pack.yaml`, and the pack id
referenced by blueprints must all match. Pack ids follow
`^[a-z][a-z0-9-]*$`.

## How blueprints invoke a pack

Add the `browser_packs:` field to any blueprint phase (additive to
`blueprint.schema.yaml`; existing blueprints remain valid without
changes):

```yaml
phases:
  - name: inspect-landing
    skill: test-audit-design-impeccable
    checkpoint: false
    browser_packs:
      - homepage-audit
```

The phase may list one or more pack ids. The field is parallel to
`subroutines:`; do not mix pack ids into the `subroutines:` list.

At runtime, the phase invokes `invoke/browser-pack` (see
[`.claude/skills/_shared/subroutines/invoke/browser-pack.md`](../skills/_shared/subroutines/invoke/browser-pack.md)),
which:

1. Resolves the id against the pack registry at
   `.claude/browser-packs/`.
2. Validates caller inputs against the pack manifest's `inputs[]`
   schema.
3. Expands the pack's flat `ops[]` list into sequential
   `connectors/browser-automation` invocations.
4. Bubbles up any `BrowserCoreError` with a `pack_id` context field.

## What packs are not

- **Not a second orchestrator.** No `if:`/`when:`/`loop:`/`retry:`/
  `wait:`/`assert:` keys. If a recipe needs branching, it stays as
  skill-local logic.
- **Not a template-string DSL.** `outputs[].format` is literal
  (`file | string | json`); caller inputs substitute into `with:`
  args as values, not templates.
- **Not a replacement for `connectors/browser-automation`.** The
  connector is still the primitive that talks to `browser-core`.
  Packs sit above it; skills that do not need pack semantics keep
  calling the connector directly.
- **Not a service.** No daemon, no runtime process, no state beyond
  what `browser-core` already owns.

## Verification

`bun run framework:verify` runs three pack-related checks:

1. Every `pack.yaml` under `.claude/browser-packs/` validates against
   [`.claude/schemas/browser-pack.schema.yaml`](../schemas/browser-pack.schema.yaml).
2. Every blueprint phase's `browser_packs:` entry resolves to a
   registered pack (and matches the kebab-case id pattern).
3. The `browser-core` global skill is installed at either
   `~/.claude/skills/browser-core/` or `~/.codex/skills/browser-core/`.

Live Chrome readiness stays with `bun run browser-core:install-verify`.

## Promotion criteria

Browser automation uses a four-stage confidence ladder:

1. **Exploratory dry run**
   Home: `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/`
   Exit: one green run and an ops list that reduces to canonical ops.
2. **Project recipe**
   Home: `.spec/workspaces/<ws>/browser-automation/recipes/<recipe-id>/`
   Exit: schema-valid recipe, repeat runs, and typed inputs.
3. **Candidate pack**
   Home: `.claude/browser-packs/<pack-id>/` with `status: candidate`
   Exit: non-author signoff, live smoke proof, and an operator-observed
   soak window.
4. **Verified global pack**
   Home: same folder, flipped to `status: verified`
   Deprecation stays in the same folder by flipping `status: deprecated`.

The `status:` field is the machine-checkable trust signal. It is
optional in `pack.yaml` and defaults to `candidate`. Registry output
surfaces `[status]` beside `id@version`, and invocation warnings may
emit `pack.candidate` or `pack.deprecated` to stderr.

See [Browser Pack Review](browser-pack-review.md) for the reviewer bar
and [Browser Pack Candidates](browser-pack-candidates.md) for the
proving-workflow and internal-promotion inventory.

## Related

- [Browser Pack Authoring](browser-pack-authoring.md) - manifest
  schema, flat-ops constraint, worked example.
- [Browser Project Overlays](browser-project-overlays.md) - workspace
  recipes, overrides, and dry-run manifests.
- [Browser Pack Candidates](browser-pack-candidates.md) - promotion
  inventory.
- [Architecture](architecture.md) - where packs fit in the framework
  layout.
- [`.claude/browser-packs/README.md`](../browser-packs/README.md) -
  registry home.
- [`.claude/schemas/browser-pack.schema.yaml`](../schemas/browser-pack.schema.yaml) -
  manifest schema.
- [`.claude/hooks/infrastructure/pack-registry.ts`](../hooks/infrastructure/pack-registry.ts) -
  registry module.
- [`.claude/skills/_shared/subroutines/invoke/browser-pack.md`](../skills/_shared/subroutines/invoke/browser-pack.md) -
  invocation subroutine.
