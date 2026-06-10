# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/02p-blueprint-attach-fields/`

## User Intent Snapshot

Add additive blueprint frontmatter fields declaring extension points - where extensions may attach and which extension ids a blueprint allows.

## Observed Symptom

Blueprints have no way to declare that an optional capability may attach after a given phase because the phases array is closed.

## Expected Behavior

A blueprint declares attach points by extension id following the browser_packs additive-field precedent while every existing blueprint stays valid unchanged.

## Scope Of The Leaf

Additive fields in .claude/schemas/blueprint.schema.yaml plus authoring guidance in .claude/workspaces/global/blueprints/_template.md; no existing blueprint edits.

## Recommended Direction

Additive optional fields binding blueprint-level allowed-extension declarations to named attach-point phase boundaries, never self-injection, with the exact field names settled in leaf planning.

## Acceptance Criteria

The schema accepts blueprints with and without the new fields, all existing blueprints validate unchanged, and the template documents the authoring shape with one worked example.

## Constraints And Exclusions

No id-resolution enforcement here (the verification leaf owns it) and no orchestrator composition behavior.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/docs/browser-packs.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
