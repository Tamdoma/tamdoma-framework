# Design: skill-template-patterns

## Binding decisions, verbatim

From issues/chart/single-source-contracts/forks/skill-template-patterns.md, `## Taken` (A's pick under full autopilot), final-shape P6 with check correction K4:

In `_template/SKILL.md`, `meta-create-skill/kit/partitioned-skill-template.md` and `meta-create-skill/subroutines/phases/whole-skill-default.md`, replace each concrete `unit_execution` path pattern block with a pointer to a live skill whose patterns `unit-execution-lanes.test.ts` already checks (`arch-create-wireframe` for the workspace-context lane, `design-create-mockup` for the output-local lane) (B, D; C, E: third surface). The whole `unit_execution` example block in `whole-skill-default.md` (mixed: stale spec path, output-local pair, stale `subroutine_path` value `"subroutines/batch/"`; the field itself is live, D) is replaced by the two pointers (C). Removed-field teaching means `outputs.deliverable_path` only, in four files: the three above and `kit/skill-template.md` (B,C). `context_loading.targets.subroutines` and the dispatch boilerplate `subroutines: ["partition/name"]` are live and stay (D,E). No test extension to templates (D: needs a text scraper, 3a). The leaf owns the complete stop for the template-path-convention-drift lesson and retires it.

Reason: signpost 2a (remove the copies; the lane test on live skills still catches a bad pattern) and 3a (no scraper for one lesson-mined seed). Foreclosed: fixing the two seed lines only (the generating procedure keeps the stale path); extending the lane test to templates (E dissent stands).

Exclusions, recorded only: collapsing the three templates into one (A,D); other template fields not rejected by a validator.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: prose change proven by a grep in the leaf report, the reviewing seat's reading and the existing lane test; no committed test asserting absent strings. Retire clause: after this leaf no authoring surface carries a copied pattern, so a later path move cannot leave one stale; the line is removed in this diff.

## Leaf architecture

- Owned: `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`, `.claude/skills/meta-create-skill/kit/skill-template.md`, `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`, one `learnings/LESSONS.md` line and `learnings/history/2026-09-14-template-path-convention-drift.md`.
- Consumers: `meta-create-skill` (default route `phases/whole-skill-default`, which sends single-deliverable authors to `kit/skill-template.md`); `_template/SKILL.md` is read by `context-paging-walk.test.ts` (front matter does not parse there). Open for the plan: grep at base for tests or scans that read these four files and confirm none pins a removed line.
- Overlap: `catalog-columns` edits the catalog section of the same four files; file overlap only. `learnings/LESSONS.md` uses `merge=union`; the merge seat checks the removed line stays absent after rebase.
