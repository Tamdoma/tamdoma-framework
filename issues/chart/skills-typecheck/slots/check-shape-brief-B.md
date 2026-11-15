# Fork notes brief: check-shape (skills-typecheck, #621)

You are a consultant on chart skills-typecheck in repo /home/ivan/Work/infra/tamdoma/framework (main checkout; do not edit tracked files, do not commit). Your task: write blind notes on the open questions of one fork, as your own position.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## What you receive

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/INTAKE.md
- The fork, read its `## Question` and `### Carries` only: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/check-shape.md
- Related forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/scope.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/backlog-and-leaves.md
- Locks: the opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/map-merged.md; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/signposts.md section `## Taken`, and its `## Needs` line beginning "N4 late item, 2026-11-14, supplied 2026-11-14T08:38:23Z (A, skills-typecheck map" plus the line beginning "Operator answer 2026-11-14T08:38:23Z".
- Do not read any other file under `slots/` of this chart except map-merged.md, and do not read `.env` files or any token value.

## Task

Answer check-shape Q1 to Q5. Measure where it helps: a scratch tsconfig outside the repo (your own temp folder, absolute include paths, `typeRoots` pointing at the repo's `node_modules/@types`) run with the repo's `npx tsc` is allowed. Note that the main checkout's `node_modules/@types/@types` self-symlink makes any config without `types` fail TS2688 here (map M6).

Write blind notes per question with the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section `## Blind peer exchange` (the paragraph beginning "For the opening map"): the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; any question you would ask that the fork does not ask.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/check-shape-B.md, then run `hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/check-shape-B.md"`.
