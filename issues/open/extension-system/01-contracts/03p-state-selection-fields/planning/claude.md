# Position

Selections must live in workspace runtime state frontmatter because that is the surface resume, crash recovery, and `admin-project-status` already read, and because the schema already has a precedent for exactly this kind of additive runtime field: `workflow_state:` and `resume_state_path:` were added for the resume contract without breaking hook runtime checks (`.claude/schemas/state-workspace.schema.yaml`).

# Recommended Direction

- Add one additive optional frontmatter block to `state-workspace.schema.yaml`:
  - `extensions.selected: [<extension-id>, ...]` — the current truth the walk composes from.
  - `extensions.log: [{ action: add|remove, id, recorded: <iso> }, ...]` — minimal append-only change trail for late add/remove auditability.
- Keep the block optional with an absent-means-none reading so every existing workspace state validates unchanged.
- Update the seed template at `.claude/workflow/templates/workspace-state-template.md` to seed the empty shape, since `ensure-spec-exists.ts` copies it when an active workspace lacks `orchestrator/state.md` (`.claude/docs/reference-index.md`, Workflow section).
- Round-trip rule: whatever parser/writer the hooks use for workspace state must read and re-emit the block losslessly; this leaf owns proving that with the schema's existing validation lane, not with new runtime behavior.

# Risks

- Hooks that validate workspace state (`validate-mode-source.ts` and friends) must tolerate the new block; additive-optional posture covers this, but the leaf should run the hook self-tests to prove no rule rejects unknown-but-schema-valid fields.
- Storing only ids (not resolved definitions) is deliberate — state stays small and the registry stays the single source of definition truth — but it means a deleted registry extension leaves a dangling selected id; the verification wave's id-resolution check is the backstop, and that dependency should be recorded in this leaf's Phase Contracts row.
- `log` entries need a timestamp source; workspace state writes already stamp dates elsewhere, reuse that convention rather than inventing a format.

# Simpler Alternative

`extensions.selected` only, no log. Genuinely defensible for v1 since composition needs only the selected list; I keep the log because the operator-locked add/remove flow (parent seed, decision 6) makes "why is this extension gone" a real future question and an append-only list is nearly free. If Codex argues the log is YAGNI, that is a legitimate fork for synthesis.

# Checklist

- [ ] `extensions` block added to `state-workspace.schema.yaml`, optional, with `selected` and `log` item fields.
- [ ] Existing workspace states validate unchanged (absent block accepted).
- [ ] `workspace-state-template.md` seeds the empty shape.
- [ ] Hook self-tests (`bun run hooks:selftest` lane) pass with a state file carrying the new block.
- [ ] Selections round-trip through the state parser/writer used by hooks.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
