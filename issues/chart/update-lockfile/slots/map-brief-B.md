# Opening map brief: update-lockfile, slot B

You are consultant slot B for the chart door (slot A) on chart `/home/ivan/Work/infra/tamdoma/framework/issues/chart/update-lockfile`. Work blind: do not read any other `map-*.md` file in this folder.

## Task

Write an independent territory map for this chart's destination. Cover:

1. The material forks: decisions that change the outcome, each with the options you see, what each could break or invite later (not only now), and your pick with reason and cost.
2. Questions an experienced practitioner would ask (bun lockfile behavior, consumer updater design).
3. Pitfalls over the work's lifetime and what removes each (a part of an option, a probe before handoff, a done-criterion, or an operator step).
4. Evidence per claim with tier (operator, practitioner, better-than-training, model-knowledge), source path:line or URL, and date read. Model knowledge only with the searches that found nothing stronger.
5. Any external operation a leaf would need (CLI command, API call) that must be proven by a real call before handoff.
6. Fog: material work whose question you cannot yet state precisely.

Check the live surface. Run read-only commands only. Do not edit any repo file. Scratch experiments go under `/tmp` in a fresh directory you delete afterward.

## Inputs

- Intake (destination, sources verbatim): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/update-lockfile/INTAKE.md`
- Live surface to start from (find others yourself):
  - `/home/ivan/Work/infra/tamdoma/framework/package.json` (script `framework:update`)
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-factory-update/SKILL.md`
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-factory-update/scripts/run-factory-update.ts`
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-factory-update/scripts/root-files.ts`
  - `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-factory-update/test/` (root-lock, root-package-* fixtures)
  - `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`
- Locks: none yet. The work lands as lifecycle leaves in the framework repo (registered key `framework`).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the updater code here is the subject). Reads name sections, never line ranges.

## Return

Write your map to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/update-lockfile/slots/map-B.md`. Compact notes, no preamble. End your turn after writing it.
