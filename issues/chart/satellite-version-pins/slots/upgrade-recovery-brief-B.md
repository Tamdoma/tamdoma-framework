# Brief: fork upgrade-recovery, slot B

You are slot B, a consultant to the chart door (slot A) for chart `satellite-version-pins` in repo `/home/ivan/Work/infra/tamdoma/framework` (base: current `main`). This is a blind exchange: write your own position, not a review of anyone else. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Source code under study is the subject of the work and may be read in full.

## Context you receive

- Intake (reports verbatim plus earlier agent findings): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-version-pins/INTAKE.md`
- Live surfaces: `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` (`ensureNetworkAssignments`), `render-sites.ts` (`renderSites`, `resolveRendererVersion`), `apply-review-repair.ts`, `photo-gate.ts`, and their tests in the same skill.
- Related fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-version-pins/forks/split.md` (Question section only).
- Locks: host scripts run current source, so fixes reach networks pinned to older renderers without a new renderer. Operator values: simplicity, function over form, removing over adding, systems thinking, speed and price.
- Operator corrections: none for this fork.

## Questions

Q1. #374: delete the third-branch halt in the upgrade branch of `ensureNetworkAssignments`, or separate pure planning from persistence (write a site's variant-assignment.json only after its render completes)?

Q2. #365: release seed-source duplicates for selected upgrade targets, or add an explicit reassignment operation?

Q3. #374 also observed no failed network-build ledger entry: should halts raised in `render-sites.ts` `renderSites` before the per-site loop (the `ensureNetworkAssignments` prepass, `planFavicons`) write the failed `network-build` phase_log entry, or stay exit-code-only?

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-version-pins/slots/upgrade-recovery-B.md`. Per question, five parts: (1) your pick with reason and cost; (2) each rejected option with reason; (3) evidence with tier (better-than-training for inspected code), source path and function, and date; (4) pitfalls over the work's lifetime and what removes each (a design part, a done-criterion, or a probe); (5) any question you would ask that this fork does not. Keep it compact.
