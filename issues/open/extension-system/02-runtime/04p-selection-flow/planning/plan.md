# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `02-runtime`
Issue root: `issues/open/extension-system/02-runtime/04p-selection-flow/`

## User Intent Snapshot

Teach blueprint selection to ask the extension questions up front and give the operator a pre-attach-point add/remove surface that writes state.

## Observed Symptom

Nothing asks the operator whether the client needs an offered optional capability, and no surface exists to change that answer before its phases run.

## Expected Behavior

At blueprint selection the operator answers per offered extension, and before the walk reaches an attach point the operator can add or remove an allowed extension with state updating accordingly.

## Scope Of The Leaf

The admin-select-blueprint skill's up-front extension ask plus the add/remove admin surface, writing the state fields from the contracts wave.

## Recommended Direction

Extend admin-select-blueprint with the up-front ask over the blueprint's allowed extensions and resolve whether add/remove is a new admin skill or an extension of an existing admin surface against host conventions.

## Acceptance Criteria

Selection writes the state fields, add/remove succeeds strictly before the attach point and refuses after it with a message naming the mini-blueprint escape hatch, and selections survive resume.

## Constraints And Exclusions

No retro-insertion, no removal after extension phases executed, and the mini-blueprint mechanism is referenced but unmodified.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/docs/phase-lifecycle.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
