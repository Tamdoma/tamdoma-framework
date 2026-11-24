# Fork notes brief: page-data-design (slots B and C)

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Task

Write blind notes for the fork at /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/forks/page-data-design.md, `## Question` and `### Carries` only (its Findings are empty; do not read any other seat's notes in slots/). Note shape: the `## Blind peer exchange` section of /home/ivan/.claude/skills/chart-issues/assets/questions.md, the paragraph starting "For the opening map" (five parts per question: pick with reason and cost; each rejected option with reason; evidence with tier, source and date; pitfalls with what removes each; any question the fork does not ask).

Permitted context: the intake at /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/INTAKE.md, the fork's carries, framework main at /home/ivan/Work/infra/tamdoma/framework, and the Buffalo repo read only at "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" (writer pages under `.spec/workspaces/website/deliverables/writing/`, page data under `website/src/data/` and `website/src/data/_approved/`).

Ground every pick in inspected code on main: callers of `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`, `dev-build-astro/kit/contracts.md`, `kit/section-content.ts`, `scripts/approved-page-data.js` and its readers, `subroutines/phases/content-extraction.md`, `scripts/generate-status-pages.mjs`, `.claude/workflow/orchestrator/parallel.md` "Selected-page rewrite", `_shared/scripts/batch-lane.ts` and `unit-outcomes.ts`. A cheap measurement is allowed: run the main extractor on a copy of one Buffalo family's writer pages in a temp folder and compare with the Buffalo `_approved` data. Never write into either repo.

Under 200 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/page-data-design-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
