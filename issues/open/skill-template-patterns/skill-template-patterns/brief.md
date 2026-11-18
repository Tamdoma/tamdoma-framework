# Brief: skill-template-patterns

## What

1. The `unit_execution` example blocks in `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` and `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` are each replaced by a pointer to two live skills whose patterns the lane test already checks: `arch-create-wireframe` for the workspace-context lane and `design-create-mockup` for the `[output_path]` lane. The whole block goes, including the stale `subroutine_path: "subroutines/batch/"` value in `whole-skill-default.md`. (B,C,D,E)
2. Those three files and `.claude/skills/meta-create-skill/kit/skill-template.md` stop teaching `handoff.outputs.deliverable_path`; they name `handoff.outputs.deliverable_dir` only. `context_loading.targets.subroutines` and the dispatch boilerplate `subroutines: ["partition/name"]` are live and stay. (B,C,D,E)
3. The `learnings/LESSONS.md` line for `learnings/history/2026-09-14-template-path-convention-drift.md` is removed, and that history file gets `Applied <date> by <commit>: authoring templates point at live unit_execution patterns instead of copying them`.

## Why

#663: the templates teach `/.spec/[workspace]/context/[project]/...` patterns; `decideSpecPath` blocks the `_batch-assignments.yaml` path, and with the `workspaces/` prefix all three. `whole-skill-default.md` is the procedure `meta-create-skill` actually runs and holds a third copy. The templates also teach `outputs.deliverable_path`, which `validate-handoff-schema.ts` rejects. `unit-execution-lanes.test.ts` checks every live skill's patterns but cannot read templates, so a copied pattern in a template drifts unseen; a pointer to a checked live skill cannot.

## Done-criteria

1. The three `unit_execution` authoring sections point at `arch-create-wireframe` and `design-create-mockup` instead of copying patterns, and none of the four files teaches `outputs.deliverable_path`. Proof: the leaf report's `grep -nE "spec_path_pattern|manifest_path_pattern|batch_assignments_pattern|deliverable_path"` over the four files returns nothing; the reviewing seat reads the changed sections. (B,C,D,E)
2. The two pointed-at skills' patterns still pass the lane check and the skill shapes stay valid. Proof: `bun test --isolate ./.claude/hooks/tests/unit-execution-lanes.test.ts` and `bun run skills:scan` pass on the leaf's head. (B,D)
3. The lesson stops: its `learnings/LESSONS.md` line is gone and the history file carries the Applied line. Proof: the diff.
