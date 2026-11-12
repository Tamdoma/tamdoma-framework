# Brief: fork notes, chart network-distinct-values, fork closing-pass

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The text-check fork is taken: the operator answered 1a, 2a, 3a, 4a, 5a, 6a. This is the next fork. You write your own blind notes on its questions. A writes its own in parallel and you do not see them.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Answer the five questions in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/closing-pass.md`, section `## Question`, using its `### Carries`.

Your return is blind notes per question in the fork-note shape you used for the scope and text-check forks: the pick with its reason and cost, each rejected option with its reason, the evidence with tier, source and date, the pitfalls with what removes each, and any question you would ask that the fork does not ask.

Two additions for this fork:

- For Q3, state today's rule first: which site receives the repair when the content floor finds a repeat between two sites that are both being worked on, with the source.
- At the end, add a short section `## Split`: how you would cut this chart's work into leaves that can each be checked alone, which depends on which, and the done-criteria you would insist on. Keep it to what the taken forks require.

Evidence tiers, highest first: `operator`, `practitioner`, `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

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
- The taken forks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/scope.md` and `forks/text-check.md`, section `## Taken` of each.
- Your own earlier notes and rebuttals, which you hold. Do not read `slots/closing-pass-A.md`.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/closing-pass-B.md`. Plain words, short lines.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/closing-pass-B.md"
```
