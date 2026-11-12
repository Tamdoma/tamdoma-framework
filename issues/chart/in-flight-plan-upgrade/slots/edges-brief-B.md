# Brief: fork notes, chart in-flight-plan-upgrade, fork edges

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The address fork is taken as A's autopilot pick: 1a and 2b, with your three rebuttal points accepted and bound. This is the fourth and last fork of this chart: where the live-network refusal sits and what an interrupted replan leaves. A writes its own notes in parallel and you do not see them.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Answer the two questions in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/edges.md`, section `## Question`, using its `### Carries`.

Your return is blind notes per question, your own position, with the five parts of a fork note: the pick with its reason and cost. Each rejected option with its reason. The evidence with tier, source and date. The pitfalls with what removes each. Any question you would ask that the fork does not ask.

Evidence tiers, highest first: `operator`, `practitioner`, `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

Points to settle with evidence, because the picks depend on them:

- Q1: every way a plan run reaches a network with a deployed site today (an update run with an open cycle, a run with cycle history all closed, a run with no cycle at all), what each does per site, and which existing tests pin that behaviour. Name the tests a blanket halt (1b) would break.
- Q1: who writes and removes the pending deploy record, whether a stale one can outlive a finished deploy, and what resolves it. A network must not become unreplannable for good because of a leftover record.
- Q1: what "invalid evidence is an error" means in code for `deployedSiteIds` and the snapshot read today.
- Q1: for a predeploy repair run (an open cycle on a never-deployed sibling inside a network that has deployed sites), confirm it stays an update run and is not touched by 1a.
- Q2: the order of writes in a plan run under the replan contract (ledger change that drops early records, per-site renames, the phase log entry) and whether a second run after a kill at each point ends with the same bytes as an uninterrupted run. A free probe on a prepared fixture copy is allowed. Name any input the second run reads from a half-written state that could change its result.
- Q2: which existing check stops a build, approval or deploy from using output made from the older plan, and whether it covers a plan changed after the build.
- For every option you pick: name what it adds (a check, a stop, a file, a code path) and what already catches the failure that addition guards. Nothing is added when something existing already catches it. An option that adds a block beyond the operator's scope decision needs the operator, so say so plainly.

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
- The taken forks in the same chart folder, section `## Taken` of each: `forks/scope.md`, `forks/replan-contract.md`, `forks/address.md`.
- Session signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own earlier notes, which you hold. Do not read A's notes or the merged files for this step.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/edges-B.md`. Plain words, short lines.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/edges-B.md"
```
