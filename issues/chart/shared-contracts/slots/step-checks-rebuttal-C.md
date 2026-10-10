# Step checks rebuttal, slot C, 2026-10-10

Read: step-checks-merged.md only. Disagreements only. Repo evidence at HEAD b7ff45e46, inspected 2026-10-10. Tier: repo inspection = practitioner; binding decision or correction = operator.

## R1 X1: an explicit availability field is a second copy of the route

Disagree with B. The route order plus `outputs:` already state who produces what; a per-input field restates it and can disagree with it. `source` already exists on ManifestEntry (hooks/types/contracts.ts:13) with one value, `deliverable`, and nothing in the validator uses it to relax a demand. Adding a second hand-kept value repeats that pattern. B's ambiguity case (two earlier entries produce one key) is a static finding, `produced-key-ambiguous`, which is cheaper than asking every subroutine author to name a producer by hand and keep it current. Practitioner.

## R2 X2: there is no step boundary to hook in the inline lane

Disagree with B's mechanism and with leaving it open.

- No hook runs between subroutines. grep of .claude/hooks/pretool and .claude/hooks/posttool for `subroutine` finds no file; validation runs at skill dispatch (pretool-skill) and skill completion (skill-completion.ts). The inline lane is the agent reading `subroutines/<partition>/<name>.md` in route order and executing inline (common-boilerplate.md Dispatch Contract, "read each target in route order and execute inline"). There is no tool call between two prose steps for a hook to attach to, so "validate at the real step boundary in both lanes" has no enforcement point in the inline lane. Practitioner.
- Inside a multi-step script the boundary is a function call. A validator outside the process cannot see it; the producer's typed return is the only check that exists, and it already does.
- The enforceable rule for the inline lane is structural: a value that crosses a subroutine boundary in the inline lane must be a file declared in `outputs_written` with `schema:` (reads-declaration Taken 1a), and the consumer declares it in `reads:`. An in-memory prose value handed from one inline subroutine to the next is then not a representable contract, which is what removes the class. A's observation that the inline lane has no typed return is the reason for this rule, not a reason to add a runtime check. Operator correction (systemic fix) plus practitioner.
- Completion-time is the one real boundary available after dispatch. skill-completion.ts could validate every `outputs_written` entry with a schema at skill end, which covers the last producer in a route; it does not cover mid-route steps and should not be presented as doing so.

## R3 X3: B's "validate the local plan for empty routes" builds on a path the validator already closes

Disagree with keeping the fallback.

- For a skill with a `routes:` map, a handoff that resolves no route is already refused: `phase-route-required` (validate-handoff-schema.ts:1536-1537) in blueprint mode and `direct-route-required` (:1538-1540) in direct mode. 37 of the 39 SKILL.md files that carry the "resolved route carries no entries" paragraph have a `routes:` map, so for them the paragraph describes a run the gate never admits. The two without routes are arch-define-entity and _template. Practitioner.
- The paragraph is not harmless text. dev-cf-workers-deploy/SKILL.md:211 says the empty route chooses the subroutine by `deploy_action`, which is the duplicated choice that let #183's reporter expect `route: bring-up` with `deploy_action: review_deploy` to mean a review deploy. Deleting it removes the second name for the choice.
- common-boilerplate.md Dispatch Contract ends "A phase without `route:` resolves the `default` route." blueprint.schema.yaml:62-65 says the opposite ("absent there is an error, not an implicit 'default'"), and the validator agrees with the schema. The shared boilerplate contradicts the gate today; validating a local plan on top of it keeps two contracts alive. Practitioner.

## R4 X4: verified_inputs cannot hold produced values

Disagree with B. `verified_inputs` is written by the orchestrator before the handoff is written (invoke-contract.md:62-72, "Before writing the handoff JSON, verify every path-backed input"; handoff-drafting.md:89), and validateVerifiedInputs runs at pretool (:1088-1180). A produced value exists only after dispatch, so there is no moment at which the orchestrator can list it. The only way B's rule works is if the handoff is rewritten mid-run, which no hook does. Once produced keys leave the effective manifest (M1), `verified_inputs` lists exactly the outside paths that validatePathInput (:858-881) already checks itself. Practitioner.

## R5 M3 wording: desired_state is cross-phase, not route-internal

Partial disagreement with M3 as written. `workspace_path` and `container_path` are route-internal (produced by api/workspace-resolver and api/resolve-target, both in the same skill, both absent from `execute`). `desired_state` is not: gtm-desired-state.json is written by output/write-deliverables (write-deliverables.md:70-76) in the `plan` route, phase analytics-apply-plan, two phases before analytics-apply-execute (local-business-website.md:234-248). It is an outside input of the `execute` route under Taken 4a and belongs in `reads:` with the deliverable's schema, checked at dispatch, not in a route-producer finding. Lumping the three hides that the fix for desired_state is reads-declaration and the fix for the two paths is route composition. Practitioner.
