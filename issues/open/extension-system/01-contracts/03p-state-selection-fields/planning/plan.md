# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/03p-state-selection-fields/`

## User Intent Snapshot

Add additive workspace state frontmatter fields recording selected extension ids and pre-attach add/remove changes.

## Observed Symptom

Workspace runtime state cannot record which optional capabilities the operator selected, so a composed walk could not survive resume or crash recovery.

## Expected Behavior

Selected extension ids and their add/remove history are durably recorded in workspace state frontmatter and readable by resume, status, and walk composition.

## Scope Of The Leaf

Additive fields in .claude/schemas/state-workspace.schema.yaml plus the workspace state seed template; no orchestrator behavior.

## Recommended Direction

Additive schema fields mirroring how workflow_state and resume_state_path already extend the workspace state contract, plus the matching seed template update.

## Acceptance Criteria

The schema accepts states with and without selections, the workspace state template seeds the empty shape, and recorded selections round-trip through parse and write.

## Constraints And Exclusions

No selection UX (the runtime wave owns it) and no composition logic.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/workflow/templates/workspace-state-template.md`
- `.claude/docs/framework-overview.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
