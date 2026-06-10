# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `05-authoring`
Issue root: `issues/open/extension-system/05-authoring/08s-meta-create-extension/`

## User Intent Snapshot

Build the meta-create-extension authoring skill that authors the extension definition itself - the inserted phase list referencing existing skills plus the contribution map - with skill sufficiency analysis routing gaps to meta-create-skill and meta-update-skill-subroutines.

## Observed Symptom

Authoring an extension by hand requires manually coordinating the registry definition, skill availability, consumer-skill subroutines, and Phase Contracts rows with nothing checking sufficiency or suggesting what goes where.

## Expected Behavior

The skill takes an extension intent, runs skill sufficiency analysis over the planned phases the way meta-create-blueprint already does for blueprints, routes missing skills to meta-create-skill and missing consumer-skill integration subroutines to meta-update-skill-subroutines, and scaffolds a schema-valid definition referencing only existing skills.

## Scope Of The Leaf

New .claude/skills/meta-create-extension/ composing with the existing meta-create-skill and meta-update-skill-subroutines skills; no changes to the runtime mechanism and no skill authoring inside this skill.

## Recommended Direction

Mirror meta-create-blueprint's skill sufficiency analysis at extension scale - extensions are inserted phases that use skills as building blocks, so the authoring skill creates definitions and delegates every skill-side gap to the existing meta skills.

## Acceptance Criteria

The skill produces a schema-valid extension whose references pass all four verify checks without hand-editing, halts with a routed sufficiency report when a phase's skill does not exist, and lands consumer-skill subroutine stubs via meta-update-skill-subroutines with its Phase Contracts impact gate.

## Constraints And Exclusions

Depends on every prior wave, never authors skills itself (meta-create-skill owns that), performs no runtime mutation of skills at attach time, and uses the fixture extension as the acceptance target.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
