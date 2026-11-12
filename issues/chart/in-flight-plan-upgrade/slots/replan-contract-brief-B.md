# Brief: fork notes, chart in-flight-plan-upgrade, fork replan-contract

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The scope fork is taken: the operator answered 1a, 2a, 3a. This is the second fork: what a replan keeps, changes and redoes. You write your own blind notes on its questions. A writes its own in parallel and you do not see them.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Answer the three questions in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/replan-contract.md`, section `## Question`, using its `### Carries`.

Your return is blind notes per question, your own position, with the five parts of a fork note: the pick with its reason and cost. Each rejected option with its reason. The evidence with tier, source and date. The pitfalls with what removes each. Any question you would ask that the fork does not ask.

Evidence tiers, highest first: `operator` (material the operator placed or named in the intake), `practitioner` (a named person or team with a track record), `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

Points to settle with evidence, because the picks depend on them:

- Q1: what each existing step after `network-plan` does today when it is re-entered after the plan changed. For content prep, writing, finalize, review, photo gate, homepage design, build and review prep: does it detect a changed input per unit and redo only that unit, redo everything, or keep old work without noticing? Name the function that decides. Say which changes it cannot detect (for example a page whose slug is unchanged but whose title, subject or links changed).
- Q1: whether a per-site list of what a replan changed exists today (the phase log records output hashes per file) or would be new.
- Q2: whether a plan rerun on unchanged inputs and the same seed writes byte-identical plan files today. A free probe on a prepared fixture copy is allowed. If not identical, name what differs.
- Q2: what a planned domain purchase or an operator-chosen name depends on, so that a changed name after a replan would hurt.
- Q3: which repair decisions a `baseline: 'none'` cycle records (withdrawn links, pending and applied ideas, choices), where each is stored, and whether applying them again on top of a full replan is something existing code can do or new machinery.
- For every option you pick: name what it adds (a check, a stop, a file, a code path) and what already catches the failure that addition guards. The operator's rule is that nothing is added when something existing already catches it.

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
- The taken scope fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/scope.md`, section `## Taken`.
- Session signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/signposts.md`, sections `## Taken` and `## Needs`.
- The runbook: `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/runbook.md`, sections `## Rework` and `## Commands`.
- Your own map and scope notes, which you hold. Do not read A's notes or the merged files for this step.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/replan-contract-B.md`. Plain words, short lines.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/replan-contract-B.md"
```
