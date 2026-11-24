# Chart map brief, mini-blueprint-path, slots A, B and C

Same brief for every seat. Work blind: do not read map-A.md, map-B.md or map-C.md in this folder until yours is written. You may read the shared opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/map-merged.md (sections "Systemic problems" P6, "Forks per chart" the K6 line) as a carry.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal (operator's words, verbatim)

"find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/mini-blueprint-path/INTAKE.md: seeds #816 and #820 copied verbatim, plus the `## Agent findings` note from chart review-by-template (the repair round bound is counted in `gate-repairs.ts emit`, which direct-mode verify runs never reach). Working outcome (to be settled by this map): a mini-blueprint phase runs through the blueprint machinery (repairs route, inputs resolved), and no handoff dispatches with an unresolved placeholder.

## Locks

1. Each seed's `## Operator decision` section in INTAKE.md, verbatim. Both: "Fix this in the framework, not only on this site."
2. Session signposts, A's picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mini-blueprint-path/forks/signposts.md `## Taken` and `## Needs`. 3a: a producer/consumer/checker contract lives in one executable definition every side imports; prose points to it. 4a: hooks keep hard safety and spend guards only; workflow checks sit at the script boundary of the step that owns them; a misfiring hook is narrowed or deleted before its scoping is repaired. 5a: proof by committed fixtures and Buffalo replay; any paid re-record cut into its own leaf. 6a: new walks only, no migration, no change to the Buffalo site. N2 (paid budgets) supplied: A sets bounds. Reading of "simplify": a check that runs at the boundary of the step owning the rule and lets a later step, stored copy or rerun be deleted counts; a check added on top of an unchanged pipeline does not.
3. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, "Standing design lines", especially what a script may decide (one right answer only) and the machinery line.
4. admin-design-mini-blueprint's own description: "It is not a permanent workspace blueprint, does not create a new skill folder, and does not add runtime modes, schema fields, or persistent plan artifacts." Say whether each option you propose breaks this sentence, and if it does, whether the sentence itself should change.

## Live surfaces

- Framework repo (destination), main at HEAD: /home/ivan/Work/infra/tamdoma/framework. Entry: docs/reference-index.md. Cited in the seeds: `.claude/hooks/infrastructure/handoff-route.ts` (`resolveHandoffPhaseDetailed` and the mode check), `.claude/skills/_shared/scripts/gate-repairs.ts` (`run-dir`, `emit`, `repairs_with`), `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/skills/admin-design-mini-blueprint/SKILL.md` and `kit/quickref.md` (the `<filled-by-orchestrator...>` convention), `.claude/skills/admin-mini-blueprint/`, `.claude/skills/write-review-copy/SKILL.md` Step 0, `.claude/skills/test-verify/SKILL.md` epilogue, the handoff resolver (`handoff-resolver.ts`, its `draft` and `--existing-handoff` lanes), `handoff-drafting.md`, and whatever hook or script dispatches a handoff.
- Buffalo Exterminators repo (read only, never change it): "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators". Evidence cited in the seeds: test-verify log `2026-11-21-3758b46d-6eef-43b1-a1e6-4d0acd615cda.md`, planner log `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-265c-4a32-a132-e7b09ecef32d.md`, handoff `.spec/workspaces/website/orchestrator/handoffs/a4534fc4-4fe3-4419-b8c2-bf829078a600.json`, and the verify-render handoff of that walk (`mode: direct`).
- Open leaves touching this area (read briefs, check collisions, do not re-chart): /home/ivan/Work/infra/tamdoma/framework/issues/open/review-by-template/repair-round-bound and review-findings-by-cause (repair round bound counted in `emit`), and the rest of /home/ivan/Work/infra/tamdoma/framework/issues/open/. Open chart of this session that may overlap: issues/chart/hook-guards (#796, #822, #830, #831). Closed issue #779 (render-verify repairs refused by the phase guard, blueprint mode) for what landed then.

## Task

Write a proportional territory map for this chart only:

1. Per seed, what main does now for the cited mechanism (path and symbol), and whether a landed leaf already changed it (unchanged, partly fixed, fixed). For #816 answer the seed's "Not inspected" line: does a direct handoff carry enough phase data for `repairs_with` to resolve, and what exactly is missing.
2. How a mini-blueprint walk runs today end to end: plan approval, handoff drafting, dispatch, each phase's handoff mode, and where it differs from a blueprint phase. List every consumer that branches on `mode: blueprint` vs `direct` (path and symbol) and what each would do with a mini-blueprint phase.
3. The material forks still open after the locks and signposts, each as one question with two or three options, what each option removes, and what it could break or invite later. At least cover: #816 (mini-blueprint phases get blueprint-shaped handoffs and run the normal machinery vs the repair pipeline accepts `direct` handoffs that name a phase vs a mini-blueprint phase writes no repairs and the orchestrator converts findings by rule); #820 (placeholders resolved at plan time so none reach a handoff vs the planner names a run-time source a script fills vs a refusal at the dispatch boundary naming the input, and where that boundary is: resolver `draft`, a hook, or the receiving skill's Step 0); whether the `<filled-by-orchestrator>` convention should exist at all.
4. Removals: prose, conventions, branches or hand steps this chart can delete, with evidence nothing else needs them.
5. Proof: which done-criteria are pure script (fixtures, committed Buffalo copies of the handoffs and plan), which need a live walk, and whether any needs a paid model re-record (name the recording and the model-facing input that changes).
6. Pitfalls over the work's lifetime (a mini-blueprint phase that now triggers full-blueprint gates or state transitions it should not, a placeholder check that refuses a literal `<` in valid input, a repair round bound that never counts mini-blueprint rounds) and what removes each.
7. A proposed leaf split by outcome with actual dependencies only, naming any wait on other charts' leaves.
8. Foreseeable operator-only needs not already in signposts `## Needs`.

Cite path and symbol for every code claim. Mark low-confidence items. Keep it under 200 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/mini-blueprint-path/slots/map-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
