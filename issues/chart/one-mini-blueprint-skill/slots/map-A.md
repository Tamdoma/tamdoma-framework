# Opening map, slot A (written before reading B or C)

## Forks
F1 Fold shape. The two contracts today live on two skills because typed entry needs `argument-kind: positional` (`.claude/hooks/userprompt/typed-entry.ts` refuses typed handoff skills) while a planner log under `logs/<skill>/` needs a dispatched handoff (`.claude/hooks/validation/validate-log-route.ts` `validateLogRoute` blocks `log-facts-context-missing` unless `logFactsContextForLogPath` in `.claude/hooks/infrastructure/log-facts.ts` finds a declared-output window or skill_dispatch). Options:
- a. `admin-mini-blueprint` positional inline: the main agent plans by the planner rules (moved into the skill or its kit), shows the plan for approval and walks. Plan-on-disk crash resume needs a home that is not a skill log (log-route blocks it).
- b. `admin-mini-blueprint` positional + `context: fork`, effort high (W3/H-A moves to the new name): the fork plans and returns the `## Phase Plan` in its reply; no log under logs/ (blocked); crash resume loses its on-disk plan unless the main agent writes it somewhere allowed.
- c. `admin-mini-blueprint` handoff + fork: keeps log, paging and resume; typed `/admin-mini-blueprint` is refused (loses #585's typed start).
- d. Change a shared hook (typed-entry or log-route) to admit one shape holding both; signpost 3a allows it only if a-c cannot hold the locked outcome.
Low confidence on which is cheapest until the crash-resume home is settled.
F2 Crash resume home (only for a/b): where the approved plan lives on disk so `## Session-Crash Resume` still works, or resume narrows to re-deriving from written phase handoffs plus Recent-Actions.
F3 Model and effort: contracts-verify `EFFORT_ORACLE` and `OPERATOR_2026_09_23` key `admin-design-mini-blueprint` (opus, high, W3/H-A); `collectSkillFrontmatterFindings` refuses `effort` without `context: fork` (B signposts M2). Under a, effort high cannot be declared; under b/c it moves to the new key.

## Surfaces
- Delete `.claude/skills/admin-design-mini-blueprint/` (SKILL.md, kit/quickref.md).
- Rewrite `.claude/skills/admin-mini-blueprint/SKILL.md` with the planner's rules (Classify, Phase owners, QA rules, Parallel hints, Phase Plan shape, Design Request Walk, Malformed plan).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` `## Plan Walking` step 3, `## Planner Log Location`, `## Malformed Plan Recovery` step 2, `## Session-Crash Resume`.
- `.claude/workflow/orchestrator/resume-round-trip-example.md`.
- `.claude/workflow/scripts/contracts-verify.ts` `EFFORT_ORACLE`, `OPERATOR_2026_09_23`.
- Tests naming the planner: `.claude/hooks/tests/{mini-blueprint-entry,typed-entry,batch-scripts,handoff-inputs-checked,variant-handoff-examples}.test.ts`; `.claude/hooks/tests/context-loading-coverage.md`.
- `.claude/workflow/skill-shape-contract.md` lane paragraph naming the inline dispatching-entry shape (dispatch-contract L2) if that shape disappears.
- About 200 recorded `*.jsonl` transcripts name the skill in skill listings: untouched (signpost 4a) unless a test reads the name.

## Consumers
`run-factory-update.ts` `planUpdate`: a path installed but not incoming with HEAD equal to installed is a `remove` operation; a locally edited copy becomes a local edit and stops. So a release without the folder removes it in consumers with no new code (5a). Old logs under `.spec/**/logs/**/admin-design-mini-blueprint/` are consumer data, untouched.

## Pitfalls
- Typed start regresses (option c): removed by keeping positional, or a done-criterion in typed-entry.test.ts that `/admin-mini-blueprint` passes.
- Planner rules lost in the move: done-criterion that the merged skill states the Design Request Walk rules the runbook points at.
- Stale contract key: contracts-verify raises `stale-oracle-entry`; done-criterion contracts-verify passes.
- Dangling references: a check that no live file outside recordings and issues/ names the old skill.

## Host behavior
Option b rests on the host forking a typed positional skill and returning its reply to the main agent; 14 positional+fork skills (admin-satellite-*) already run so (B signposts M3). Cheapest proof: those skills' existing use, low confidence without a probe.

## Split
One leaf.
