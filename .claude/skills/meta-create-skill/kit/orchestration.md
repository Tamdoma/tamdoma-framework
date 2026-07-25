# Create Skill Orchestration

Sibling-skill directives must carry the canonical lane sentence from `/.claude/workflow/skill-shape-contract.md#cross-skill-lane-annotation`: Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.

## Default Route

When `handoff.subroutines` is omitted or empty and the handoff contains the required skill creation inputs, run `phases/whole-skill-default`.

Targeted reruns may execute `semantic/description-generation` or `validation/placeholder-scanning` directly when the objective names that surgical work. A non-empty `handoff.subroutines` array is mandatory and ordered.

## Whole-Skill Flow

The default phase loads the handoff, chooses whole-skill versus partitioned shape, validates scope/name/output/process inputs, reads existing patterns, generates content from the appropriate template, optimizes the description, creates folder structure, applies validation and quality criteria, runs placeholder checks, prepares handoff notes, and writes the execution log.

## Generation Boundaries

Whole-skill output remains first-class for simple skills. Partitioned output is used only when the generated skill has repeated units, branches, phases, or target-specific procedures. The generator must emit plural `subroutines` guidance and avoid recreating singular selected-target fields.
