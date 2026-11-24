# Chart map brief, hook-guards, slots A, B and C

Same brief for every seat. Work blind: do not read map-A.md, map-B.md or map-C.md in this folder until yours is written. You may read the shared opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/map-merged.md (sections "Baseline", "Systemic problems" P7 and P8, "Forks per chart" the K7 line, "Removals" R6 and R8) as a carry.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal (operator's words, verbatim)

"find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/INTAKE.md: seeds #796, #822, #830, #831 copied verbatim, plus the `## Agent findings` notes from chart one-home-per-fact (the declared-output write window in `validate-orchestrator-work.ts` `validateWritePath` is not bound to its caller; an observation for this map, not a seed). Working outcome (to be settled by this map): hooks keep hard safety and spend guards only; checkpoint approval without the word-match ceremony; no effort failure from the caller's effort on TaskStop; #830 and #831 verified fixed on main and closed.

## Locks

1. Each seed's `## Operator decision` section in INTAKE.md, verbatim. #796: the A/APPROVE match and the A/B/C/D menu are removed, any word of approval counts when the agent recognizes the operator approved, approval is still required at every checkpoint, across the framework; not in scope: changing the Buffalo Exterminators project. #822: fix in the framework. #830 and #831: fix in the framework, and "The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check."
2. Session signposts, A's picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/forks/signposts.md `## Taken` and `## Needs`. 4a: hooks keep hard safety and spend guards only; when a hook misfires, narrow or delete it before repairing its scoping; workflow checks move to the script boundary of the step that owns them. 3a: a contract lives in one executable definition every side imports. 5a: proof by committed fixtures and Buffalo replay; any paid re-record cut into its own leaf. 6a: new walks only, no migration, no change to the Buffalo site. N2 (paid budgets) supplied: A sets bounds. Reading of "simplify": a check at the boundary of the step owning the rule that lets a later step, stored copy or rerun be deleted counts; a check added on top of an unchanged pipeline does not.
3. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, "Standing design lines", especially what a script may decide (one right answer only; a model's recognition of intent is the model's choice, never a keyword match) and the machinery line.

## Live surfaces

- Framework repo (destination), main at HEAD: /home/ivan/Work/infra/tamdoma/framework. Entry: docs/reference-index.md. Cited in the seeds: `.claude/hooks/userprompt/userprompt-controls.ts` (`checkpointDecision`, `handleCheckpoint`), `.claude/workflow/orchestrator/interaction-checkpoints.md` (the A/B/C/D menu and the clear rule), the #515 `approval_skill` route and `CHECKPOINT OVERRIDE: SKIP`, every consumer of the B/C/D states (`reviewing`, `changes_requested`, stop), `.claude/hooks/posttool/posttool-taskstop-skill.ts` (`effortLevelOf`), `.claude/hooks/infrastructure/effort-evidence.ts` (`mismatchReason`), `.claude/hooks/scripts/effort-evidence-reconcile.ts`, `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/hooks/infrastructure/step-commit.ts` (`renderHeldPrint`), `.claude/hooks/userprompt/userprompt-controls.ts` and `hook-state-tracking.ts` held-list joins, `.claude/hooks/infrastructure/verification-gates.ts` (`gateInputs`), `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/hooks/validation/validate-orchestrator-work.ts` (`validateWritePath`). Release lag: Buffalo runs main 1533d719d7; compare each mechanism at that commit and at HEAD (`git log 1533d719d7..HEAD -- <path>`).
- Buffalo Exterminators repo (read only, never change it): "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators". Evidence cited in the seeds: `.spec/workspaces/website/orchestrator/effort-evidence.jsonl` record `8e7cf6e0-1ef3-47aa-ba05-eee9585bb847`, the build log `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-be23f022-b155-4ee0-a351-a71c465b86e7.md`, the walk's `state.md` and checkpoint records, saved hook outputs if any remain.
- Host contract for TaskStop and UserPromptSubmit payloads: the installed Claude Code hook documentation (use the claude-code-guide agent or the docs it cites; name the source and date). The #822 seed left "whether `effort.level` is ever the fork's level" uninspected.
- Open leaves touching this area (read briefs, check collisions, do not re-chart): /home/ivan/Work/infra/tamdoma/framework/issues/open/ (notably review-edit-guards, one-gate-path, walk-gates-carry-phase, handoff-inputs-checked). Closed leaves for #699, #515 and the #830/#831 fixes (053cbb7f3a, bfa99cc5bd) under issues/closed/.

## Task

Write a proportional territory map for this chart only:

1. Per seed, what main does now for the cited mechanism (path and symbol), and whether a landed change already fixed it (unchanged, partly fixed, fixed), with the commit. For #830 and #831, name the smallest replay that proves the fix on the seed's own evidence (a committed fixture from the Buffalo data or a real invocation), whether the fix reaches Buffalo's installed revision, and whether either seed is fully closed or has an uncovered part.
2. #796 end to end: who asks for checkpoint approval, what the hook does with each reply, every consumer of each gate state, and how `approval_skill` and `CHECKPOINT OVERRIDE: SKIP` fit. What the agent-recognition design looks like: who records the approval (the orchestrator agent through a script call naming the gate, a skill, or the hook) and what one-right-answer guard stays (for example the gate named exists and is open, a user prompt arrived since the gate opened). State whether the B/C/D states have live consumers or can be deleted.
3. #822: what the TaskStop hook can know about the stopped fork (host payload contract, the fork's transcript), whether TaskStop should record effort evidence at all, and whether the open effort failure blocking every dispatch is itself a hard safety or spend guard under 4a. Cover the seed's second ask: a false record can be cleared without a full rerun.
4. Every hook in `.claude/hooks/` classified against 4a in one table: hard safety, spend guard, or workflow check (and which step's script boundary it would move to). Only list hooks with evidence of a misfire or a removal this chart's goal supports; mark the rest out of scope in one line. Include the caller-unbound write window observation.
5. The material forks still open after the locks and signposts, each as one question with two or three options, what each removes, and what it could break or invite later. At least cover: the #796 approval record (who writes it and what script guard stays); #822 (delete TaskStop effort evidence vs read the fork's own transcript vs keep and let reconcile re-read TaskStop records); whether this chart moves or deletes any other hook under 4a, or records them only.
6. Removals with evidence nothing else needs them (prose, menu text, states, branches, records).
7. Proof: which done-criteria are pure script (fixtures, committed Buffalo copies), which need a live session, and whether any needs a paid model call.
8. Pitfalls over the work's lifetime (an approval recorded for the wrong gate, an agent that approves without the operator, a removed guard that was the only spend stop, a deleted effort check that hid a real mismatch) and what removes each.
9. A proposed leaf split by outcome with actual dependencies only, naming any wait on other charts' leaves.
10. Foreseeable operator-only needs not already in signposts `## Needs`.

Cite path and symbol for every code claim. Mark low-confidence items. Keep it under 200 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-guards/slots/map-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
