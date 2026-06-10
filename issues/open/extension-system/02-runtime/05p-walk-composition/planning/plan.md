# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `02-runtime`
Issue root: `issues/open/extension-system/02-runtime/05p-walk-composition/`

## User Intent Snapshot

Define how the orchestrator composes the effective phase sequence from the blueprint plus selected extensions and detects the attach-point boundary.

## Observed Symptom

The orchestrator only walks the static frontmatter phases array, and nothing defines how selected extension phases join the walk or how their contributions reach later handoffs.

## Expected Behavior

The effective sequence is deterministically derivable from blueprint plus state selections at any session boundary, and contributed subroutines and inputs merge into the named downstream phase's handoff.

## Scope Of The Leaf

Orchestrator workflow runbook surfaces under .claude/workflow/orchestrator/ covering the composition rule, boundary detection, and handoff contribution merge; no admin skill changes.

## Recommended Direction

Resolve materialize-at-selection versus derive-per-step against the resume and mini-blueprint precedents, and specify contribution merge order plus checkpoint semantics inside bundles.

## Acceptance Criteria

The composition rule is documented with a worked yes/no selection example, attach-point boundary detection is defined for the add/remove gate, and the contribution merge produces a valid handoff per handoff-schema.

## Constraints And Exclusions

No hook or verify enforcement (the verification wave owns it) and no nesting or divergent-branch behavior.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
