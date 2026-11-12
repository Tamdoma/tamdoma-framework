# Brief: fork notes, chart in-flight-plan-upgrade, fork address

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The replan-contract fork is taken: the operator answered 1a, 2a, 3b. The session is now on autopilot: A answers the remaining forks by the evidence and the signposts, and your notes are the independent second view. This is the third fork: which source decides a site's address (report #592). A writes its own notes in parallel and you do not see them.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `d41fd0ce3f`).

## Task

Answer the two questions in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/address.md`, section `## Question`, using its `### Carries`.

Your return is blind notes per question, your own position, with the five parts of a fork note: the pick with its reason and cost. Each rejected option with its reason. The evidence with tier, source and date. The pitfalls with what removes each. Any question you would ask that the fork does not ask.

Evidence tiers, highest first: `operator`, `practitioner`, `better-than-training` (primary documentation, source code, a measured result), `model-knowledge` (only with the searches that found nothing stronger).

Points to settle with evidence, because the picks depend on them:

- Every place a site's own host reaches the built site (structured data, canonical link, sitemap.xml, robots.txt, Open Graph tags, absolute links in page bodies), and for each whether it comes from the renderer's lookup at build time or from a baked plan or body file.
- Which plan files and which written files hold the site's own host as text.
- What the planner does today when the ledger address differs from the config address (pass, halt, with which code).
- Whether an existing check catches a host mismatch in the built page before review, and when it runs.
- For 2b: whether writing site-owned URLs at build is a no-op for a deployed site whose baked host equals its ledger address, so live output stays byte-identical. A free probe on a prepared fixture copy is allowed.
- For 2c: what a paths-only shape would require of live networks' frozen plan files.
- For every option you pick: name what it adds (a check, a stop, a file, a code path) and what already catches the failure that addition guards. Nothing is added when something existing already catches it. An option that adds a blocking check needs the operator, so say so plainly.

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- This repo only.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say what you ran.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/INTAKE.md`, including section `## Source: Tamdoma/tamdoma-framework#592`.
- The fork's `## Question` and `### Carries`, at the path above. Do not read its `## Findings`.
- The taken forks: `forks/scope.md` and `forks/replan-contract.md` in the same chart folder, section `## Taken` of each.
- Session signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own earlier notes, which you hold. Do not read A's notes or the merged files for this step.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/address-B.md`. Plain words, short lines.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/in-flight-plan-upgrade/slots/address-B.md"
```
