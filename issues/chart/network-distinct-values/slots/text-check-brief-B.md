# Brief: fork notes, chart network-distinct-values, fork text-check

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The scope fork is answered: the draws stay, and this chart delivers one collection rule for all authored text. This fork settles how that rule works. You write your own blind notes on its questions. A writes its own in parallel and you do not see them.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Answer the five questions in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/text-check.md`, section `## Question`, using its `### Carries`.

Your return is blind notes per question, your own position, with the five parts of a fork note: the pick with its reason and cost. Each rejected option with its reason. The evidence with tier, source and date. The pitfalls with what removes each. Any question you would ask that the fork does not ask.

Ground each pick in the code. In particular:

- The order of the pipeline steps and what each stage can read: which text sources exist when the content check runs, when the designer package is written, when the build exists.
- For each text source: the file and field, who writes it (a model skill, a script from the plan, the operator), and which existing cross-site check reads it today.
- Whether a string on a built page can be mapped back to its source file and repair unit, and through what.
- For Q4: what an update or a repair on a network in flight may rewrite today, and what is locked.
- For Q5: what the existing missing-peer tests assert and why.

Evidence tiers, highest first: `operator` (material the operator placed or named in the intake), `practitioner` (a named person or team with a track record), `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- This repo only.
- A free local probe is allowed without writing inside the checkout. Say what you ran.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/INTAKE.md`.
- The fork's `## Question` and `### Carries`, at the path above. Do not read its `## Findings`.
- The answered scope fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/scope.md`, and the merged notes you already rebutted.
- Session signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own map and notes, which you hold. Do not read `slots/map-A.md` or `slots/scope-A.md`.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/text-check-B.md`. Plain words, short lines.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/text-check-B.md"
```
