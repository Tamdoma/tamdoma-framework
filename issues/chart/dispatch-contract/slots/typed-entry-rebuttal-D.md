# Rebuttal, fork typed-entry, slot D

Read 2026-11-12 at HEAD d8314d882d. Evidence is tier better-than-training (code and docs read today). Paths are under `.claude/`.

## Options
None. I checked the precedent line: `skills/admin-satellite-decommission/SKILL.md` and `skills/admin-satellite-status/SKILL.md` do tell the worker to draft with `handoff-resolver.ts` and invoke through the canonical lane.

## Evidence
- R1 The new N4 line is right that the typed-entry item is not consumed under a. It should be withdrawn from the needs sheet, not left pending. A pending row asks the operator to approve a change to what blocks that no leaf will make.

## Pitfalls
- R2 `log_path`, A's merge. I accept "no dependency on log-path-rule" and withdraw my "wait". I do not accept that the pitfall is removed. The existing drafting steps do not fill the field today. They say only "Write `outputs.log_path` under `/.spec/` or `/.temp/`" (`workflow/orchestrator/invoke-contract.md`, Step 5 output text), and the resolver reports it missing with no value (`hooks/infrastructure/handoff-resolver.ts`, the `provide_output` next step). The agent then guesses the category from the skill prefix. The planner's prefix is `admin` and its category is `administration`, so this skill is exactly the #594 case. A wrong guess blocks the planner's log Write, and the log is the planner's only product.
  - Remover with no second path rule: the entry points at the one sentence that already names the planner's log location, `workflow/orchestrator/mini-blueprint-plan.md` ("Locate the planner log at `.spec/workspaces/<active>/logs/administration/admin-design-mini-blueprint/<date>-<slug>.md`"). It reuses an existing wording and adds none. When log-path-rule lands, that pointer goes.
  - Done-criterion: a draft made by following the entry's text passes the write hook's log check for the planner (`hooks/validation/validate-spec-path.ts` `decideSpecPath`).
- R3 "The agent plans inline instead of dispatching", merged remover. The pretool test shows that a drafted handoff plus a Skill call is admitted. That already works today and does not test the pitfall, which is what the agent does after a typed expansion. Only the entry's text and the live typed run cover it. Record the live run as owed before handoff, as the 2026-10-17 fork did for its host probe (`issues/chart/dispatch-records/forks/typed-skill-entry.md`, Findings: "The real host probe is still owed before handoff"). It waits on N1 and a grant.
- Other pitfalls: none.

## Points where slots differ
- `log_path` handling: see R2. My position is now A's, plus the pointer and the done-criterion.
- Hiding the other declarations: none. Needs sheet for the three contradicting skills. C's host probe of `user-invocable: false` should come before any edit, because my claim about that key is from memory.
- Long-name refusal naming the short entry: none. I agree with A. The refusal text stays generic.
