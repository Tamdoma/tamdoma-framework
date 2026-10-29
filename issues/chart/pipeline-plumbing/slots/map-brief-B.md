# Opening map brief, slot B

You are consultant slot B for a chart door (A) charting seven framework issues in one chart. Work blind: do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/pipeline-plumbing/slots/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/pipeline-plumbing/INTAKE.md: issues #450, #451, #454, #457, #459, #466, #467 verbatim and the operator's words. Theme: pipeline plumbing that blocks or misleads a phase after correct work (handoff-resolver [project] falls back to phase scope; dispatch validator fills outputs_written placeholders only from inputs; unconditional outputs_written obligation for a no-forms run; context-delivery joined-body mismatch when a page starts with a newline; advance-phase --manifest strict blueprint compare; harness-ended background child never terminal; slot claims surviving finished batches until the 1 h TTL). Reports cite release 7427df845 / 8e87f3ad consumer copies; check each against the current framework source (HEAD on main). Operator values for picks: simplicity, function over form, removing over adding, systems thinking (loops, targets, sensors, inputs, outputs), speed and price.

## Live surfaces

Under /home/ivan/Work/infra/tamdoma/framework/.claude/:
- hooks/infrastructure/handoff-resolver.ts (interpolatePattern, draft), workflow handoff schema, blueprint schema phase inputs (#450, #451)
- hooks/validation/validate-handoff-schema.ts (subroutine outputs_written placeholder check), skills/dev-build-astro/subroutines/prep/forms-provision.md (#451, #454)
- hooks/infrastructure/deliverable-verification.ts (collectRouteObligations), hooks/posttool/skill-completion.ts; prior art for a mode that writes no file: closed #338 fix (git log) (#454)
- skills/_shared/scripts/context-pages.ts (pageBodies, paginate), hooks/infrastructure/context-delivery.ts (joinBodies, classifyDelivery), skills/meta-batch-slot-*/SKILL.md, inject-context.ts (#457)
- workflow/scripts/advance-phase.ts (blueprintPhaseRecords and the other strict blueprint compares), hooks/infrastructure/blueprint-resolution.ts sameBlueprintIdentity; prior fix #357 (git log) (#459)
- hooks/scripts/recheck-completion.ts, hooks/infrastructure/hook-state-tracking.ts child terminal judgment (#466)
- hooks/pretool/pretool-skill.ts, hooks/posttool/skill-completion.ts (finalizeDispatch, releaseSlotDispatch), hook-state-tracking.ts (claimSlotDispatch, pruneSlotDispatches), userprompt/userprompt-controls.ts, .claude/settings.json hook timeouts; prior fix #337 (git log) (#467)
- /home/ivan/Work/infra/tamdoma/framework/package.json `framework:verify*`, docs/reference-index.md, learnings/LESSONS.md
- /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Locks

None. Destination: framework. Route: lifecycle. Steps on main (edits under issues/) are the door's, not a leaf's.

## Task

Own territory map, proportional: per issue whether the defect still exists on HEAD and its mechanism with evidence (tier, source, date); the system view (why each reached consumers: two producers of one value disagreeing, writer/checker rule drift, state that outlives its producer, a sensor that cannot tell done from stuck); material forks with options, your pick, what each could break later; pitfalls and what removes each; a proposed leaf split (only real dependencies order work; independently checkable outcomes can be parallel leaves).

Do not change any repo file; measurements in a scratch copy only.

Return: write your map to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/pipeline-plumbing/slots/map-B.md and end your turn.
