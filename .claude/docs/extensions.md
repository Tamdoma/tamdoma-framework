# Extensions

Extensions are declarative blueprint composition units. A blueprint can
reference an extension id, and later composition logic can insert the
extension's phases plus merge its explicit target-phase contributions.

## Authoring Shape

Each definition uses two files:

- `extension.yaml` - raw YAML manifest validated against
  `.claude/schemas/extension.schema.yaml`.
- `extension.md` - required `## Phase Contracts` coverage using the extension
  `### Coverage` table grammar, plus human rationale for the definition.

Definitions live under `.claude/extensions/<extension-id>/`. The registry
README owns layout and id-equality rules.

The `meta-create-extension` skill generates this two-file shape from an
extension intent, verifying phase-skill and subroutine sufficiency and
routing missing capabilities to their owning meta skills before it writes;
hand-authoring follows the same shape and stays valid.

## Manifest Semantics

The manifest declares ordinary blueprint phase entries in `phases[]`.
Those phase items reuse the blueprint phase field inventory:

```text
name, skill, checkpoint, actor, scope, parallelizable, parallel-with,
inputs, route, repairs_with, browser_packs, invokes_blueprint
```

The manifest also declares `contributions[]`. Each contribution names a
`target_phase` and may provide `subroutines` and `inputs`.

## Contribution Merge

Subroutine contributions are validated statically against the target
skill's subroutine catalog but are not carried into the handoff: the
handoff has no `subroutines` field, and dispatch is governed by the
resolved route (the target phase's `route:` key, or `handoff.route` for
a targeted dispatch). A contribution that must change the dispatched
subroutine set requires a `route:` on the target phase naming a route
that includes those entries.

Input contributions merge into the target phase's `inputs` object.
A colliding key whose value is identical after YAML parsing (structural
equality) merges cleanly. Colliding keys with differing values are
composition errors, never silent overrides, because handoff inputs are
verified before skill invocation.

## V1 Limits

`activation_mode: insert-or-skip` is the only activation behavior. The
single allowed value leaves room for a future divergent-branch activation
mode without changing the field name.

`nesting: forbidden` is the only nesting policy. The single allowed value
reserves a future policy slot while making v1 recursion impossible.

Extensions do not add conditionals, loops, retries, templates, implicit
targeting, wildcard phase selection, or a second orchestrator.

Workspace-local incubation remains outside this registry, following the
browser recipe precedent under `.spec/workspaces/<ws>/browser-automation/`
described in `.claude/docs/browser-packs.md`.

## Boundaries

Blueprint placement fields are defined by the blueprint attach-field leaf.
The composition walk is defined by
[extension-composition.md](../workflow/orchestrator/extension-composition.md).
A real registry fixture is defined by the fixture-extension leaf.

Runtime hooks that reason about phase identity, order, scope, inputs,
checkpoints, or advancement consume the derived effective sequence. The
file-only blueprint phase parser remains limited to blueprint authoring and
static parser checks; selected extensions must never disappear at a hook seam.

`framework:verify` auto-discovers registry definitions, validates
`extension.yaml`, and checks `extension.md` Phase Contracts coverage for
extension-internal phase boundaries. Extension coverage uses a
`### Coverage` table with `produced_by` and `consumed_by` columns.

## Illustrative Example

This example is illustrative only. It is not a registry-resident
definition.

```yaml
id: search-console-handoff
version: "1.0.0"
description: Adds search console evidence capture before report rendering.
activation_mode: insert-or-skip
nesting: forbidden
phases:
  - name: search-console-evidence
    skill: test-verify
    checkpoint: false
    actor: skill
    scope: evidence-capture
contributions:
  - target_phase: render-report
    subroutines:
      - validation/source-citation-check
    inputs:
      search_console_evidence_path: .spec/workspaces/seo/deliverables/search-console/evidence.json
```
