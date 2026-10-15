# Step checks

## Question
How does a route mark which inputs exist outside it and which a step produces, so the handoff validator stops demanding produced values and blueprint route references are checked statically?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 4a

## Findings
- validate-handoff-schema.ts:1004,1334 flattens subroutine inputs into dispatch inputs (B F1)
- execute-api-sequence.md:69 names producer outputs as later inputs (B F1)
- Blueprint route refs unchecked by contracts-verify (B,C); instance: workers-deploy-run #183
- 2026-10-10 exchange: slots/step-checks-{B,C,merged,rebuttal-B,rebuttal-C}.md
- better-than-training · validate-handoff-schema.ts:1319-1339 unions every route entry's inputs; :1017-1020 fails a missing key before provenance; :408-440 provenance covers `type: path` only. Changed: the flatten is replaced, not patched (A,B,C)
- better-than-training · contracts-verify.ts:785-793,1084 already checks phase `route:` for blueprints and extensions. Changed: the "unchecked" finding above is stale; the gap is prose dispatches (local-business-website.md:1203) (B,C)
- better-than-training · arch-create-analytics-config execute route lacks workspace-resolver and resolve-target, which produce workspace_path and container_path. desired_state is written by write-deliverables in the plan route, two phases earlier (write-deliverables.md:70-76). Changed: the two paths are a route-composition finding, desired_state is an outside input read through `reads:` (B,C rebuttals)
- better-than-training · 202 subroutines declare `outputs:`, no validator reads them (C)
- better-than-training · no hook runs between subroutines; inline lane executes prose in route order (common-boilerplate.md:85-92), validation runs at dispatch and skill completion (C). Changed: a runtime step check has no enforcement point in the inline lane
- better-than-training · validate-handoff-schema.ts:1135-1155 requires verified_inputs for manifest entries; orchestrator writes it before dispatch (invoke-contract.md:62-72). Changed: verified_inputs must use the same outside/produced split, listing outside inputs only (B,C)
- better-than-training · gate refuses a handoff with no route (:1536-1540); 3 skills hold empty-entry routes (arch-plan-satellite-network init/plan, test-audit-journey-strategy default, write-satellite-content default); the "no entries" fallback paragraph sits in 39 SKILL.md files; common-boilerplate.md says a phase without route resolves default, blueprint.schema.yaml:65 says that is an error (A check, C)
- better-than-training · audit-core.ts:143-145,923-926 typed reader accepts an incompatible artifact as an empty list (B). Changed: a reader counts as the check only when it loads the schema (reads-declaration 1a)
- 2026-10-16, from workers-deploy-run [review-deploy-route](../../workers-deploy-run/forks/review-deploy-route.md) Taken Q2 2c: dev-cf-workers-deploy phase procedures pin `deploy_action` to one value each and its `default` route is deleted. The 1a manifest union must keep each entry's enum, and that chart's admission test (matching action passes, mismatch fails) must stay green.
- Differ (resolved by Taken): explicit availability field (B) vs derived from `outputs:` (A,C); runtime step check (B) vs structural file rule (C); keep empty-route fallback (B) vs delete everywhere (C), split by A's count.

## Taken
2026-10-10, operator: "1a | 2a | 3a | 4a |"

1. 1a: availability is derived. A route entry's required input is produced when an earlier entry of the same resolved route lists the same key under `outputs:`; every other required input is outside and must exist at dispatch. The effective dispatch manifest is the union of entry inputs minus produced keys, replacing the flatten at validate-handoff-schema.ts:1319-1339 and the path-value provenance at :408-440. The `|| skillManifest` fallback at :1326 is dropped. Findings that block: `produced-input-in-handoff` (a handoff carries a produced key), `produced-key-ambiguous` (two earlier entries produce one key), `route-producer-missing` (an outside key is an `outputs:` key of a same-skill subroutine absent from or later in the route). Producer and consumer key mismatches are fixed per skill when the first run surfaces them. `verified_inputs` lists outside inputs only, using the same classification. Branch applicability uses manifest `variants.when` only. #180: workspace_path and container_path are a route-composition finding owned by analytics-apply-declined; desired_state is an outside input declared in `reads:` with the deliverable's schema. Foreclosed: 1b per-input availability field.
2. 2a: a value that crosses a subroutine boundary in a prose (inline) route must be a file declared in `outputs_written` with `schema:` and in the consumer's `reads:`; the consumer validates it on load (reads-declaration 1a). In script lanes the producer's typed return is the check. A reader counts as the check only when it loads the schema and refuses a mismatch. The count of prose steps passing in-memory values is unmeasured and is surfaced by the static check. Foreclosed: 2b runtime check between steps.
3. 3a: blueprint and extension phases gain `dispatches: [{skill, route}]` for every dispatch beyond the phase's own route, checked by contracts-verify with the same findings as `route:`. A body scan fails `prose-route-undeclared` for a `route:` token not in frontmatter; it is a net, not proof. local-business-website.md's 5 prose dispatches move into frontmatter. Foreclosed: 3b field only.
4. 4a: the "resolved route carries no entries" paragraph is deleted from skills with no empty-entry route. It stays in arch-plan-satellite-network (init, plan), test-audit-journey-strategy (default) and write-satellite-content (default), where the chosen plan is validated against targets and outside inputs before any real change. common-boilerplate.md's "A phase without route resolves default" is corrected to match blueprint.schema.yaml:65. A static check lists dependents before deletion. `deploy_action` pinning stays with workers-deploy-run review-deploy-route. Foreclosed: 4b delete everywhere, 4c keep everywhere.
