# Brief: fork notes, rework-route

You are a consultant seat (B or C) in a chart door. Write blind, independent notes. You do not see A's draft or the other seat's work.

## Task

Read the fork question at /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-gate-rework/forks/rework-route.md, sections `## Question` and `### Carries` only (do not read `## Findings`). Read the intake at /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-gate-rework/INTAKE.md. Research the live code at /home/ivan/Work/infra/tamdoma/framework (origin/main) yourself.

For each of Q1-Q4 return the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section `## Blind peer exchange` (paragraph starting "For the opening map"): the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; and any question you would ask that the fork does not ask. You may propose an option the fork does not list.

Points worth checking in code: whether phases from `content-review` onward can run on an already-built network (idempotency, refusals on existing outputs, how an entered phase finds its inputs without a predecessor handoff); what proves that an edited body was copy-reviewed before build; how a `stop` gate, `RESUME` and `enter-blueprint --at` interact; the 0.3.0 / no-cycle path in `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`.

Operator values for the pick: simplicity, function over form, removing over adding, systems thinking, speed and price.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. Code under study is the subject of the work and may be read in full.

## Return

Write your notes to the exact path given in your prompt line:
- seat B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-gate-rework/slots/rework-route-B.md
- seat C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-gate-rework/slots/rework-route-C.md

Do not edit any other file. Keep the notes compact (under 1200 words).
