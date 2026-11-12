# Brief: fork notes, chart in-flight-plan-upgrade, fork scope

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The opening maps are finished. This is the first fork: what the chart delivers. You write your own blind notes on its questions. A writes its own in parallel and you do not see them.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Answer the three questions in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/scope.md`, section `## Question`, using its `### Carries`.

Your return is blind notes per question, your own position, with the five parts of a fork note: the pick with its reason and cost. Each rejected option with its reason. The evidence with tier, source and date. The pitfalls with what removes each. Any question you would ask that the fork does not ask.

Evidence tiers, highest first: `operator` (material the operator placed or named in the intake), `practitioner` (a named person or team with a track record), `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

Two points to settle with evidence, because the picks depend on them:

- For Q1 option 1a: say which first-build cases you expect the free proof to show failing today, and whether that proof can run free on a copy of the fixture network without fresh init (your map says fresh init can call the hosting service).
- For Q2: say how often a network is partly deployed in the normal walk. Are all sites of a network deployed in one phase, or one by one over days? Name the blueprint phase and the deploy entry that decide it. This sets what option 2a gives up.

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- This repo only.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say what you ran.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/INTAKE.md`.
- The fork's `## Question` and `### Carries`, at the path above. Do not read its `## Findings`.
- Session signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/signposts.md`, sections `## Taken` and `## Needs`.
- The two open reports: `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/583-satellite-network-plan-draws-each-site-s.md` and `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/592-changing-a-planned-site-domain-through.md`.
- Your own map, which you hold. Do not read `slots/map-A.md` or `slots/map-merged.md` for this step.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/scope-B.md`. Plain words, short lines.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/scope-B.md"
```
