# Fork notes brief: backlog-and-leaves (skills-typecheck, #621), slot B

You are slot B. Repo /home/ivan/Work/infra/tamdoma/framework (main checkout; do not edit tracked files, do not commit; do not read `.env` files or any token value). Task: blind notes on the open question of one fork, as your own position.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## What you receive

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/INTAKE.md
- The fork, `## Question`, `### Carries` and the Q1 operator answer under `## Findings`: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/backlog-and-leaves.md
- Locks (taken forks, read whole): /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/scope.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/forks/check-shape.md (its `## Taken` is the config the leaves build).
- The opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/map-merged.md
- Do not read other files under this chart's `slots/`.

## Task

Answer backlog-and-leaves Q2: how many leaves, what each owns, and in what order (blocked-by only for a real dependency). Facts you should verify yourself rather than trust: the error set under check-shape's Taken config (a scratch tsconfig outside the repo with absolute paths and `typeRoots` at the repo's `node_modules/@types` is allowed), which open leaves (`akrogon status`, `issues/open/`) touch the failing files, and which `package.json` chains name the scripts that go. Consider what a leaf's done-criteria could prove with the destination's existing checks, and the lesson retirement for learnings/history/2026-11-13-skills-typecheck-fixed-list.md.

Write blind notes with the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section `## Blind peer exchange` (the paragraph beginning "For the opening map"): the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; any question you would ask that the fork does not ask.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/leaves-B.md, then run `hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/skills-typecheck/slots/leaves-B.md"`.
