# Map brief, slot C — chart satellite-design-repair

You are slot C, a consultant to the chart door (slot A, hc t1xr). Map this chart independently. Other seats' maps are excluded until all finish.

## Task

Write a proportional territory map for the two reports below, as the framework repo stands on main now (`/home/ivan/Work/infra/tamdoma/framework`, HEAD 01b06a57e2). For each report:

1. Reproduce or refute it on main first (signpost 6a). Say what you ran or read, with path and function names.
2. The material forks: questions whose answer changes what gets built. For each, the options, what each option could break or invite later (not only now), and your pick with reason and cost.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it.
4. Whether the two reports are one leaf, two independent leaves, or ordered. Only a real dependency orders work.
5. Anything surprising or contradictory, flagged.

Read-only. Do not edit any repo file. Cite `path` plus function or section, never line ranges.

## Intake

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/INTAKE.md` — both report bodies (#950, #951) and the operator's words.

## Live surface (start here, follow what you need)

- `.claude/skills/design-satellite-homepage/SKILL.md` (Work step 4; Phase lane) and `scripts/record-design-step.ts`, `scripts/design-prep.ts` (repair allowance gate, blocked rows, cycle)
- `.claude/skills/_shared/libraries/homepage-design.ts` (`DESIGN_REPAIR_ALLOWANCE`, manifest fields) and `_shared/libraries/site-design.ts` (package manifest cycle/revision/repairs_used)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` and `subroutines/phases/rendered-review-verify.md` step Merge (the other reader of the allowance)
- `.claude/skills/admin-satellite-republish/` (the update-cycle entry #951 names)
- Callers of record-design-step: `.claude/workflow/scripts/record-homepage-chain.ts`, `run-satellite-live-replay.ts`; tests `.claude/skills/design-satellite-homepage/test/design-step-log.test.ts`, `.claude/hooks/tests/record-design-step-timing.test.ts`
- Grounding: `docs/reference-index.md`, `learnings/LESSONS.md`

## Locks (session signposts, A's picks under Full autopilot)

Full record: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/forks/signposts.md` section `## Taken`. Binding here:

- 5a: fix at the owning boundary and remove the second copy. Success is derived from the result, a missing required input halts with a typed error where it enters, a script finds what it needs from its own inputs, and the outcome check is fixed before any preflight step is added. Patching the wrong copy (doc, schema, extra flag) is rejected.
- 6a: reproduce every report on main first; an already-fixed report closes with evidence.
- 7a: no live outside changes; proofs use local runs, recorded output and read-only calls.
- 3a: any new suite goes in `framework:verify:core`, never `cheap`.
- 4a: the current product contract is truth over old tests.

## Operator's standing words (verbatim, this session)

"Think about the problems from a systems perspective. Always lean towards removing redundancies while you are consulting with consultants. I do not want to stack code on top of code on top of code just to solve problems. Make all of the solutions elegant, clear, and functional. Function over form. Reducing complexity in the codebase is the key. Think about it as a systems thinker. Think about all the reinforcing and balancing loops as well as all of the stock and flow analysis. See the targets, too."

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. Code files under study are the subject of the work and may be read whole.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/slots/map-C.md`, compact notes. Then run:

`hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-repair/slots/map-C.md"`
