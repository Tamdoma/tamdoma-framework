# Position

The extension definition contract should be a near-verbatim transplant of the browser-pack registry shape, because that registry already solved the same problem (reusable content referenced by id from blueprints, schema-validated, verify-gated) and its docs explicitly record why inline residency failed (`.claude/docs/browser-packs.md`). The one structural difference: where a pack carries a flat `ops[]` list, an extension carries `phases[]` entries that reuse the blueprint phase item fields verbatim (`name`, `skill`, `checkpoint`, `scope`, `subroutines`, `inputs`, ...) per `.claude/schemas/blueprint.schema.yaml`, plus a `contributions[]` block for downstream effects.

# Recommended Direction

- Registry home: workspace-scoped `.claude/workspaces/<ws>/extensions/<id>/`, not top-level. Extensions reference workspace blueprints' phases and workspace-relevant skills, and blueprints already live under `.claude/workspaces/<ws>/blueprints/`; a website-only extension has no business resolving in the seo workspace. (Browser packs are top-level because browser workflows are genuinely cross-workspace; extensions are not.)
- Definition format: `extension.yaml` (manifest) + `extension.md` (prose doc), mirroring `pack.yaml`/`pack.md`; folder name, manifest `id`, and blueprint-referenced id must match, id pattern `^[a-z][a-z0-9-]*$` (`.claude/docs/browser-packs.md`).
- Manifest contents: `id`, `version`, `kind: insert` (the divergent-fork seam: a future `kind: choice` variant slots in without schema redesign), `phases[]` (blueprint phase item fields verbatim), `contributions[]` (each entry: `target_phase`, `append_subroutines[]`, `inputs{}`), and a reserved `requires: []` field gated to empty — the nesting seam, copying the empty-allowlist reservation pattern the browser-pack interception contract already uses (`.claude/docs/browser-pack-interception.md`).
- Schema: new `.claude/schemas/extension.schema.yaml` following the house schema style (`required_fields`, typed `fields`, nested `item_fields`).

# Risks

- Phase-item field drift: if `blueprint.schema.yaml` phase items gain fields later, the extension schema must track them; mitigate by documenting the reuse rule ("extension phases validate against the blueprint phase item contract") rather than forking a divergent field list.
- Workspace-scoped residency makes a genuinely cross-workspace extension awkward later; the `global` workspace package already exists as the escape valve (`.claude/docs/framework-overview.md`).
- Over-reserving seam fields invites cargo-cult copying; keep exactly two (`kind`, `requires`) and document both as gated.

# Simpler Alternative

One YAML file per extension directly under an `extensions/` folder (no per-id folder, no prose doc). Rejected: the prose doc is where attach rationale, operator-facing description, and the Phase Contracts rows live, and the folder shape keeps parity with packs so authors learn one layout.

# Checklist

- [ ] `.claude/schemas/extension.schema.yaml` drafted with `id`, `version`, `kind`, `phases[]`, `contributions[]`, reserved `requires: []`.
- [ ] Phase item fields cross-checked verbatim against `blueprint.schema.yaml` phase `item_fields`.
- [ ] Registry home documented as `.claude/workspaces/<ws>/extensions/<id>/` with id-match rule.
- [ ] `extension.yaml` + `extension.md` format documented with one worked example (fixture-shaped, no production content).
- [ ] Divergent-fork seam (`kind`) and nesting seam (`requires`, empty-gated) documented in the format doc.
- [ ] "Plugin" vocabulary absent from all new surfaces; "extension" used exclusively.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
