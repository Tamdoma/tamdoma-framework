# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/03p-state-selection-fields/`
Execution mode: parallel (files-disjoint with `01p-extension-schema` and `02p-blueprint-attach-fields`)

## User Intent Snapshot

Requested change: Add additive workspace state frontmatter fields recording which extension ids the operator selected and the pre-attach-point add/remove changes made to that selection.

Outcome sought: Selected extension ids and their change history are durably recorded in workspace state frontmatter - the surface resume, crash recovery, and status reporting already read - so a composed walk is reconstructible from blueprint plus state at any session boundary.

Why this matters now: Selection durability is the state half of the contract wave. The selection flow (04p) writes these fields, walk composition (05p) derives the effective sequence from them, and the resume proof in the integration leaf (07s) depends on them being the single durable record. Both runtime leaves are barrier-blocked on this contract.

Constraints and exclusions: No selection UX (the runtime wave owns it), no composition logic, no orchestrator behavior. Fields must be additive: every existing workspace state file validates unchanged.

Decision trigger: The operator locked "selections recorded in workspace state frontmatter via additive `state-workspace.schema.yaml` fields" during the 2026-06-10 grill (decision 7), choosing state frontmatter over alternative homes; the fields must exist before the runtime wave's barrier lifts.

## Observed Symptom

Workspace runtime state cannot record which optional capabilities the operator selected. Without a durable selection record, a composed walk could not survive resume or crash recovery - the orchestrator would have no way to know, in a fresh session, that the operator said "yes" to an offered extension.

## Expected Behavior

Selected extension ids and their add/remove history are durably recorded in workspace state frontmatter and readable by resume, status, and walk composition:

- absent fields mean "no extensions selected" so every existing state file stays valid,
- the recorded selection is the single source of selection truth - the registry stays the single source of *definition* truth (ids only in state, never copied definitions),
- recorded selections round-trip losslessly through whatever parse/write path the hooks already use for workspace state.

## Scope Of The Leaf

- Additive fields in `.claude/schemas/state-workspace.schema.yaml`, following the precedent of prior additive runtime fields (`workflow_state`, `resume_state_path`) that extended the workspace state contract without breaking hook runtime checks.
- The matching workspace state seed template update (`.claude/workflow/templates/workspace-state-template.md`) so freshly seeded workspaces carry the empty shape.
- A round-trip proof: a state file carrying the new fields parses and re-emits losslessly through the existing state read/write lane, and existing hook self-tests still pass.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 7: selections live in workspace state frontmatter via additive `state-workspace.schema.yaml` fields.
- Decision 6: add/remove is allowed strictly before the attach point - the state contract must be able to represent a selection that changed before its phases ran, in whatever form leaf planning settles.
- Decision 2: state records extension *ids*; definitions stay registry-resident.
- Decision 11: concept name is **extension**; "plugin" is reserved.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the extension id format the recorded selections use. (Files-disjoint; reconciled at the contracts-wave barrier like 02p.)
- Provides to `04p-selection-flow`: the fields the selection ask and the add/remove surface write.
- Provides to `05p-walk-composition`: the fields the composition rule reads to derive the effective sequence.
- Provides to `07s-fixture-extension`: the durable record the resume proof reconstructs from.

## Recommended Direction

Additive schema fields mirroring how workflow_state and resume_state_path already extend the workspace state contract, plus the matching seed template update.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Field shape: a flat selected-ids list only, versus selected-ids plus an append-only add/remove audit log? The log's value (explaining "why is this extension gone" after a pre-attach removal) must be weighed against YAGNI for v1.
2. Where the dangling-id risk lands: state stores ids only, so a registry definition deleted after selection leaves a dangling id - confirm the verification leaf's id-resolution check is the agreed backstop and record that dependency.
3. Timestamp convention for any change-history entries: reuse whatever date-stamping convention workspace state writes already use, not a new format.
4. Whether hook validation (`.claude/hooks/validation/`) needs any awareness of the new fields beyond schema-additive tolerance, and which existing hook self-test lane proves it.

## Acceptance Criteria

- [ ] `state-workspace.schema.yaml` accepts state files with and without the new fields.
- [ ] Every existing workspace state file validates unchanged.
- [ ] `workspace-state-template.md` seeds the empty shape so new workspaces start valid.
- [ ] Recorded selections round-trip through the state parse/write path the hooks use, proven with a state file carrying the new fields.
- [ ] Existing hook self-tests pass with the new fields present.
- [ ] The word "plugin" appears nowhere in the new fields or descriptions.

## Constraints And Exclusions

No selection UX (the runtime wave owns it) and no composition logic. No new state file, no new persistence surface - the fields extend the existing workspace state frontmatter contract only. The effective composed sequence is never persisted here or anywhere in state; whether composition derives per-step or materializes is 05p's question, but this leaf must not pre-empt it by adding a sequence-shaped field.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/workflow/templates/workspace-state-template.md`
- `.claude/docs/framework-overview.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
