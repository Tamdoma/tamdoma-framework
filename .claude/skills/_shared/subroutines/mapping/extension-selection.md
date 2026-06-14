---
name: mapping/extension-selection
type: shared
version: "1.0.0"
description: |
  Resolves the active blueprint's offered extensions and defines the structured
  workspace state write recipe shared by blueprint selection and pre-attach
  extension selection changes.
---

# Extension Selection

## Purpose

Resolve the active blueprint's extension offers and write extension-selection
fields through the workspace runtime state contract.

This shared procedure owns the common core only. Callers own their distinct
operator moment:

- `admin-select-blueprint` asks the initial yes/no questions and writes
  `selected_extension_ids` without log rows.
- `admin-select-extensions` handles a pre-attach add/remove delta and appends
  one `extension_selection_log` row for each applied delta.

## Inputs

| Input | Required | Description |
|-------|----------|-------------|
| Active workspace | Yes | Current workspace from `/.spec/orchestrator/state.md`. |
| Active blueprint | Yes | Bound blueprint recorded in the workspace runtime `state.md`. |
| Workspace state path | Yes | `specPath('orchestrator', 'state.md')`, resolving to `/.spec/workspaces/<name>/orchestrator/state.md` when a workspace is active. |

## Common Resolution

1. Read the workspace runtime `state.md` from the active workspace.
2. Resolve the bound blueprint through the same blueprint-resolution contract
   used by `.claude/hooks/infrastructure/blueprint-resolution.ts`.
3. Read the resolved blueprint frontmatter as structured YAML.
4. Read `extension_points[]`. If it is absent or empty, report that the
   blueprint offers no extensions.
5. For each `extension_points[]` item, keep its declared `after_phase` and
   ordered `extension_ids[]` allowlist.
6. For each offered id, read `.claude/extensions/<id>/extension.yaml` and use
   its manifest `description` as the operator-facing description.
7. Present only ids declared by the active blueprint's `extension_points[]`.
   Never offer or write an id from outside that allowlist.

## Offer Shape

Return offers grouped by `after_phase` in blueprint declaration order:

```yaml
after_phase: <phase-name>
offers:
  - extension_id: <extension-id>
    description: <manifest description>
```

## State Write Recipe

All callers use this write recipe for `selected_extension_ids` and
`extension_selection_log`.

1. Re-read the workspace runtime `state.md` immediately before writing.
2. Parse the frontmatter as structured YAML.
3. Update only the extension-selection fields the caller owns.
4. Preserve every unrelated frontmatter key and the markdown body.
5. Validate the updated frontmatter against
   `.claude/schemas/state-workspace.schema.yaml`.
6. Write the whole `state.md` frontmatter back as coherent YAML.

Do not edit state by direct string surgery, per-field regex replacement, or a
parallel persistence file.

## Manifest Read Convention

Extension ids resolve to `.claude/extensions/<id>/extension.yaml`, and the
operator-facing offer text is the manifest `description`. Registry-wide
validation, dangling-id checks, duplicate id checks, and real fixture proof are
owned by later verification and fixture leaves; this procedure defines the read
convention used by selection.

## Halt Conditions

- `HALT: NO_ACTIVE_WORKSPACE` when no workspace is active.
- `HALT: NO_BOUND_BLUEPRINT` when workspace state has no bound blueprint.
- `HALT: EXTENSION_NOT_OFFERED` when a caller asks for an id absent from the
  active blueprint's `extension_points[]`.
- `HALT: EXTENSION_MANIFEST_MISSING` when an offered id has no
  `.claude/extensions/<id>/extension.yaml` manifest.
- `HALT: EXTENSION_STATE_WRITE_INVALID` when the updated workspace state fails
  `state-workspace.schema.yaml`.

