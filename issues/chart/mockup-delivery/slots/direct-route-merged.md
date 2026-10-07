# direct-route merged round (A + B)

Sources: slots/direct-route-A.md, slots/direct-route-B.md. HEAD 09f8b8047.

Evidence (A,B): no design-create-mockup route runs build/variant-builder (SKILL.md:132-142); builder reached only via design-variant-batch units (B: batch SKILL.md:16-25). Empty-route local planning picks prep, not the builder, for a new design; it does execute page and refine flows when their inputs exist (SKILL.md:188, skill-shape-contract.md:92,120) (A, scoped by B F1). Exploration chain already declared (domain-routing.md:23, blueprint phases) (A,B). Mini-blueprint plans phases and must name declared routes (validate-handoff-schema.ts:1391-1403); its "omitted route resolves default" advice (admin-design-mini-blueprint/SKILL.md:132) is stale (B). HEAD still writes exactly 3 briefs (variant-planner.md:161-165) and checks 3 (verify-variant-plan.ts:87-92); selection Taken removes that (A,B).

## Q1 · One new design: reuse the existing flow or add a build route?
- 1a (recommended, A,B) Planner (route variant-planner) -> one design-variant-batch worker -> variant-finalize -> test-verify mockup-content -> rendered-variants review, assembled in Direct Mode or a mini-blueprint, same order as the blueprint (local-business-website.md:77-89) (B F3). No new route. Fix mini-blueprint route guidance. Cost: five dispatches for one design.
- 1b (A,B) Add a `variant-build` route. Still needs shared asset prep, finalize, content verification and review; builder DONE never ends the job (B F2). Cost: second entry contract; a bare alias to the builder lacks its injected brief and can trip PARALLEL_EXECUTION_MANDATE_VIOLATION (validate-parallel-execution.ts:375-440) (B).

## Q2 · Operator brings their own written brief: who fills in the rest?
- 2a (recommended, B) Prep accepts a supplied brief, keeps its words and provenance, fills tokens, content, requirements, section ids and staged assets, writes the normal one-unit assignment. Reports missing or contradictory facts. Never invents replacement directions.
- 2b (B) Caller supplies a fully prepared unit. The unit must still carry every prep fact and current staged asset that finalize, content verification and review need (B F2). Cost: caller owns all prep facts and the boundary must validate them.

## Q3 · Editing an existing mockup
- 3a (recommended, A,B) Keep three existing edit lanes: review findings -> batch repair units; small operator edit -> targeted; Lens feedback -> mockup-refine. Remove the targeted wrapper's mandatory external reference (apply-change.md:9-22), allowing none, keeping at most one, requiring one only when the change depends on it. Edited revision reruns affected review and content coverage (operator-run coverage for targeted edits, SKILL.md:225) (B F3).
- 3b (B) One combined create/edit route with an operation switch. Cost: duplicated repair routing, new place to lose findings or annotation history.

Pitfalls (A,B): single design gets P2 not-applicable, never fake distinctness; finished outside designs use selection's admission branch, not a fake build; brief delivered exactly once; workers never stage binaries; edits refresh the selection identity through the guarded writer.
