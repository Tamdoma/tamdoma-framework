# Brief: fork notes, transport, chart writer-checker-rule-source

You are slot B, a consultant to the chart door (slot A, hc terminal `t3k`). This is a fork exchange. Your notes are your own position, written without seeing A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework`.

## Task

Write blind notes for each question of the fork "Transport". The note parts are defined in `/home/ivan/.claude/skills/chart-issues/assets/questions.md`, section `## Blind peer exchange` (the sentence that lists the five parts of a returned peer file). Answer every question, Q1 and Q2.

Ground each pick in code you inspected for this fork. The points a pick should settle with evidence:

- How a create writer and a repair writer actually receive their brief and their instruction documents today, for page, chrome and display units, and what each option would change in that path.
- Which option lets a network that is being built receive a fix, and at which step (prep, verify, the installed framework version).
- What each option does to the text the writer model reads, and so what proof the leaves need, free or paid.
- What each option leaves in place that can drift again.

## Context you receive

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/INTAKE.md`.
- The current Question and its carries: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/transport.md`, sections `## Question` and `### Carries`.
- Related fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/scope.md`, section `## Taken`.
- Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own map and the merged map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/map-B.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/map-merged.md`.
- Operator corrections for this fork: none.

Not part of your context: A's notes for this fork and the fork's Findings.

## Live surfaces, starting points

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/context-build.ts`, `batch-lane.ts`, `batch-size-fit.ts`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/scripts/verify-network.ts` (`repairBrief`, `ITEM_KIND`), `prepare-briefs.ts`, `home-display.ts`, and the `SKILL.md` and `subroutines/` of `write-satellite-content` and `write-satellite-batch`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/site-design.ts`, `site-design-constraint.ts`, `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`.

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- This repo only.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so. Running an existing free test or script read-only is allowed when it writes nothing inside the checkout.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. You choose your own evidence.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/transport-B.md`. Plain words, short lines, a file and function for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/transport-B.md"
```
