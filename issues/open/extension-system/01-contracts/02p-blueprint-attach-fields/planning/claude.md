# Position

Attach points are properties of a phase *boundary*, not of a phase's work, so they should be declared at blueprint level rather than as another phase-item field. A blueprint-level list keeps phase entries clean and mirrors how the Phase Contracts tables already reference phases by name from outside the phases array (`.claude/workspaces/global/blueprints/_template.md`).

# Recommended Direction

- Add one additive optional blueprint frontmatter field, `extension_points:`, an array of `{ after: <phase-name>, offers: [<extension-id>, ...] }` entries, to `.claude/schemas/blueprint.schema.yaml`.
- `after:` names an existing phase in the same blueprint; `offers:` lists extension ids the operator may select. No self-injection: an extension not listed in some blueprint's `offers:` can never attach there (operator-locked decision 2, parent seed).
- Follow the `browser_packs:` precedent exactly for schema posture: additive, optional, kebab-case id pattern, with deep enforcement (id resolution, phase-name existence) delegated to `framework:verify` because the schema validator does not recurse into nested `items:` (`.claude/schemas/blueprint.schema.yaml` `browser_packs` description records this limitation).
- Update `_template.md` with one worked `extension_points:` example and an authoring note pointing at the extension registry.

# Risks

- Dangling `after:` references when a phase is renamed; the verification leaf must check phase-name existence, and the template should warn authors.
- Two extensions offered at the same attach point need a deterministic insertion order when both are selected; recommend declaration order within `offers:` and record that rule in the template now so the composition leaf inherits it rather than inventing it.
- Putting `offers:` in the blueprint couples blueprint files to extension ids; that is intentional (auditable allowlist) but means adding a new extension to a blueprint is a blueprint edit — acceptable, it is exactly how `browser_packs:` works today.

# Simpler Alternative

A per-phase boolean/field on the preceding phase item (e.g., `extension_point: true`). Rejected: it cannot carry the offers allowlist without bloating phase items, and it buries an operator-facing decision surface inside an array entry instead of making it scannable at the top of the file.

# Checklist

- [ ] `extension_points:` field added to `blueprint.schema.yaml` as optional/additive with `after` + `offers` item fields.
- [ ] All existing blueprints re-validated unchanged (no edits to any live blueprint).
- [ ] `_template.md` gains a worked example plus the insertion-order rule for multi-extension attach points.
- [ ] Schema description states that id-resolution and phase-name enforcement are delivered by `framework:verify` (verification leaf), mirroring the `browser_packs:` wording.
- [ ] Field naming kept consistent with the extension vocabulary (no "plugin").

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
