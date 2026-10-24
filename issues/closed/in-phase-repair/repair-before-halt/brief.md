# Brief: repair-before-halt

## What

One repair rule replaces the framework's stop-first default. The orchestrator applies it to every HALT and every failed in-phase step before anything reaches the operator. Local texts that send an agent's own fixable defect to the operator, or bar its rerun, are removed.

- `.claude/skills/_shared/common-boilerplate.md`:
  - The HALT Protocol states the repair rule once.
  - The Acceptance Criteria Template and the Dispatch Contract point to it.
  - "When in doubt, HALT." is deleted.
- `.claude/workflow/orchestrator/halt.md` gets an orchestrator producer-defect step. It runs before the missing-input steps and references the rule rather than restating it. (A,C)
- `.claude/workflow/orchestrator.md`'s routing table and `.claude/workflow/orchestrator/residue-triage.md`'s Scope send a failed in-phase step on an agent-produced artifact through that step before operator triage. Gate findings keep the `parallel.md` Repair Lane. (A,B,C)
- Local text:
  - `admin-satellite-publish-cadence/SKILL.md`: engine "exactly once" and the operator branch for producer-fixable proposal refusals.
  - `dev-build-astro/subroutines/prep/forms-provision.md`: "The operator fixes the briefs" for problems prep derives itself.
  - `test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md` step 6, `diff-vs-prior-run.md` step 3, and `subroutines/phases/whole-skill-analysis.md` steps 13-14 and HALT Propagation. (A,C)
  - `arch-discover-providers/subroutines/finalize/build-providers-file.md` "do not retry, patch inputs" and `finalize/dilutor-fit.md` "Surface it verbatim and stop". (A,B,C)
  - `write-content/subroutines/prep/extract-unit-specs.md`: the purchase-facts check marks a unit failed with no repair.

## Why

A stop audit of 304 leaves from the last two weeks found about 40 places where an agent detects a defect in its own output during a phase and the run stops for the operator, though the agent holds everything needed to fix it. The causes are shared:

- the boilerplate says "When in doubt, HALT" and "If ANY criterion fails: HALT: INCOMPLETE"
- `halt.md` only knows how to ask the user for missing inputs
- failed steps go straight to operator triage
- a few local lines route to the operator or forbid the rerun

Every skill HALT reaches `halt.md`, and every failed step reaches `residue-triage.md`. One orchestrator step on both routes, plus removing the blocking text, covers the sites without per-site loops. (A,B,C) Evidence: `issues/chart/in-phase-repair/` (INTAKE.md, forks/repair-rule.md, slots/stop-audit-B.md, slots/stop-audit-C.md, slots/leaf-review-B.md, slots/leaf-review-C.md).

## Done-criteria

1. The HALT Protocol section of `common-boilerplate.md` states, once:
   - the four-part repair test
   - the bound of 2 repair rounds per check per artifact, shared by a skill's own rounds and the orchestrator's re-dispatches, with a returning identical finding ending the rounds (A,B)
   - the recheck (the same check plus every freshness or binding check the repair invalidates)
   - each round recorded in the execution log
   - exhaustion as `HALT: INCOMPLETE` carrying each round's findings and the operator-supplied input still missing, or "none" (A,B)

   "When in doubt, HALT." no longer appears. `BLOCKING_ERROR` is defined as a cause the agent cannot supply.
2. The Acceptance Criteria Template's failure line and the Dispatch Contract each send a failing check on agent-produced output to that rule. Neither restates it.
3. `halt.md` has a producer-defect step that runs before the missing-input steps, including for a `MISSING_INPUT` that names an agent-produced artifact. It references `common-boilerplate.md#halt-protocol` for the test, bound and exhaustion, and states only the orchestrator actions (A,C):
   1. Read the round records already in the failed dispatch's log. An `HALT: INCOMPLETE` from the rule is already exhausted. (A,B)
   2. When rounds remain and the test holds, re-dispatch the producer with the finding, using a fresh handoff and `log_path`.
   3. Re-dispatch the halted skill only when it is a different, unfinished operation. (A,B)
   4. On exhaustion, enter the missing-input steps only for a named missing input. Otherwise report the exhausted failure with its rounds through residue triage. (A,B)

   The scope line no longer limits the runbook to missing inputs.
4. `.claude/workflow/orchestrator.md` routes a failed step on an agent-produced artifact to the `halt.md` producer-defect step first. `residue-triage.md`'s Scope reports only what remains after that step, with its rounds. Gate findings and the operator's per-problem acceptance rules are unchanged. (A,B,C)
5. `admin-satellite-publish-cadence` handles engine refusals by code and detail. (A,C)
   - A producer-fixable proposal refusal raised before the engine's first write re-dispatches `write-satellite-publish-cadence` with a fresh handoff and `log_path` and the refusal line, then runs the engine again, within the bound.
   - Every other failure still surfaces to the operator.
   - Exactly one receipt is built, from the final engine run.
   - No text bans the rerun.
   - The step names each retried code-and-detail pair, for example `MISSING_INPUT` only when the detail names `drip-proposal.json`.
6. For each code-and-detail pair the cadence caller reruns, the engine leaves `ledger.json` and `drip-cadence.log.jsonl` byte-unchanged. This is proven by the engine's own tests in `write-satellite-publish-cadence/test/`. (A,C)
7. In `forms-provision`, a malformed key or owner that prep derives itself is repaired and revalidated by prep under the repair rule before the halt. Missing or unclear purpose, recipients and attachment declarations still halt for the operator, and no partial create happens.
8. In the backlink analysis, a refusal caused by an artifact an earlier step of the same route wrote reruns that step and the refusing step under the repair rule before the HALT propagates. This covers `whole-skill-analysis.md` and `disavow-tail-build.md`. Hand-editing pulled run files or the prior pack stays forbidden, including in `diff-vs-prior-run.md`. (A,C)
9. In `build-providers-file` and `dilutor-fit`, a refusal whose remedy is a corrected agent-written observation, pool or provider record goes back to the step of the same skill that wrote it under the repair rule. Ranking decisions and genuine sourcing shortages still stop. (A,B,C)
10. In `extract-unit-specs`, a `check-purchase-facts.ts` exit 1 against a readable, complete record re-emits `inputs.purchase_facts` verbatim and reruns the checker under the repair rule. The spec is rewritten to `status: failed` only if the mismatch remains after the bound. Exit 2 (usage or input error) is routed by its cause, never labelled a purchase-facts mismatch. (A,B)
