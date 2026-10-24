# Opening map brief: rewrite-candidate (#338)

You are a consultant seat for chart-issues, chart `rewrite-candidate`. Work independently; you will not see other seats' maps until all finish.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-candidate/INTAKE.md` (the GitHub report #338 verbatim, plus operator notes).

Destination: a `write-content` prep run in rewrite mode (`inputs.rewrite_unit_ids`) that completes its work passes deliverable verification instead of ending `VERIFICATION_FAILED` on `_batch-assignments.candidate.yaml`, which rewrite mode never writes.

## Live surface (repo root /home/ivan/Work/infra/tamdoma/framework)

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (frontmatter `outputs_written`, Rewrite Mode, Step 8.5)
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` (Rewrite Mode, fit/publish step)
- `.claude/skills/write-content/SKILL.md` (prep route, inputs)
- `.claude/hooks/infrastructure/deliverable-verification.ts` (`collectRouteObligations`, obligation check)
- `.claude/hooks/infrastructure/subroutine-registry.ts` (`loadSubroutineOutputsWrittenResult`)
- other `outputs_written` consumers: `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-write-lane-reachability.ts`, `.claude/workflow/scripts/contracts-verify.ts`
- tests and drivers: `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `.claude/workflow/scripts/record-composition-spine.ts`

## Locks

None yet. Autopilot is on: A answers rounds itself; you advise.

## Task

Write a proportional territory map: the material forks that change the outcome, questions a practitioner would ask, pitfalls over the work's lifetime and what each option could break or invite later. Cite inspected file and function for every claim about this repo. Say whether a full (non-rewrite) prep run hits the same obligation, with evidence. Keep it compact (under ~80 lines).

Return path (write exactly this file): see your slot line below.

- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-candidate/slots/map-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-candidate/slots/map-C.md`
