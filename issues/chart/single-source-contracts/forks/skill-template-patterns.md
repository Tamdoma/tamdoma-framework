# Skill template patterns (#663)

## Question

1. How do authoring templates stop teaching path patterns and fields the hooks reject?
   - 1a (recommended) In `_template/SKILL.md`, `kit/partitioned-skill-template.md` and `whole-skill-default.md`, replace concrete `unit_execution` pattern blocks with a pointer to a live tested skill; remove removed handoff fields.
   - 1b Fix the two seed lines only. Cost: the generating procedure keeps the stale spec path.
   - 1c Extend `unit-execution-lanes.test.ts` to read templates (E). Cost: needs a text scraper (3a).

### Carries

Signposts 2a, 3a, 4a, 6a, 7a (forks/signposts.md). Session message 4 (system check). Head d96cde15e4. Lesson `learnings/history/2026-09-14-template-path-convention-drift.md`.

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md, slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-shape-check-{B..E}.md.

- better-than-training · `decideSpecPath` blocks the template's `_batch-assignments.yaml` path (B,C,D,E) · #663.
- better-than-training · `whole-skill-default.md` (the procedure meta-create-skill runs) holds a third `spec_path_pattern` copy; its output-local pair is valid (B,C,E) · scope.
- better-than-training · templates teach `outputs.deliverable_path` and `subroutines:` that `validate-handoff-schema.ts` rejects (C) · same mechanism.

## Taken

A's pick under full autopilot, not operator words: 1a, as final-shape P6. Rejected 1b, 1c (E dissent stands). The leaf retires the lesson line. Recorded only: one template instead of three.

Final-shape check corrections adopted: see slots/final-shape.md `## Final-shape check corrections` K1-K9 (B,C,D,E).

Leaf review corrections adopted: see slots/final-shape.md `## Leaf review corrections` (B,C,D,E).

## Charting observations
- pointer targets are checked by the existing lane test (leaf skill-template-patterns): command `bun test --isolate ./.claude/hooks/tests/unit-execution-lanes.test.ts` and `grep -n "_pattern" .claude/skills/{arch-create-wireframe,design-create-mockup}/SKILL.md`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result 7 pass 0 fail; the test reads every live SKILL.md and has expected roots for both skills; `arch-create-wireframe` uses the workspace-context lane, `design-create-mockup` the `[output_path]` lane; cleanup none; limits does not read templates.
- the validator rejects `outputs.deliverable_path` (leaf skill-template-patterns): command `grep -n "deliverable_path" .claude/hooks/validation/validate-handoff-schema.ts`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result `handoff-deliverable-path-removed: outputs.deliverable_path is removed; use outputs.deliverable_dir`; cleanup none; limits inspection.
