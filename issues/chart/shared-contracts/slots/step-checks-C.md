# Step checks, slot C notes, 2026-10-10

Blind notes. Repo at HEAD b7ff45e46, inspected 2026-10-10. Tiers: operator = binding decision or correction; practitioner = repo inspection with path:line; model = general knowledge without a repo anchor.

The fork question has two halves. Q1: how a route marks inputs that exist outside it versus inputs a step produces, so the handoff validator stops demanding produced values. Q2: how blueprint route references get checked statically. A third part covers what the same declaration gives Taken 4a (outside check before any real change, step output before the next consumer).

## Q1 Outside versus produced inputs

### Pick

Derive it, do not declare it. A route entry's required input is "produced" when an earlier entry of the same resolved route names the same key in its `outputs:` list. Everything else a route entry requires is "outside" and must exist at dispatch. No new frontmatter keyword.

- The effective dispatch manifest becomes: union of the route entries' `inputs` minus every key some earlier entry in the route lists under `outputs:`. Replaces the flatten at validate-handoff-schema.ts:1319-1339, which unions all entries and so demands produced values.
- A handoff that carries a produced key is refused (`produced-input-in-handoff`). This removes the Stopsol marker-string workaround (#180) as a representable state, instead of tolerating it.
- Produced values are checked when they exist: the consumer validates what it reads. For files that is the reads-declaration Taken 1a rule (reader loads the schema). For in-memory keys inside one script-lane run, the producer's typed return is the check; nothing crosses a dispatch, so the validator has no role there.
- Static side (contracts-verify, finding not warning): for every skill route, walk the entries in order and compute the outside set. If an outside key is an `outputs:` key of any subroutine of the same skill that is not ahead of the consumer in that route, fail `route-producer-missing`. This is #180 statically: `execute` is `[apply/execute-api-sequence, apply/declined-import]` (arch-create-analytics-config/SKILL.md routes), execute-api-sequence requires `workspace_path` and `container_path` (subroutines/apply/execute-api-sequence.md:11-19), and those are `outputs:` of api/workspace-resolver (:23) and api/resolve-target (`outputs:` block), neither of which is in the route.

Reason: `outputs:` already exists in 202 subroutine files and nothing reads it (grep of .claude/hooks for frontmatter `outputs` consumers finds only recipe, pack and run-manifest validators). Pairing `inputs.key` to an earlier `outputs.key` turns a dead declaration into the contract, and the validator computes the outside set instead of trusting a hand-kept marker. The route order is already the step order (skills execute "exact targets in order", dev-cf-workers-deploy/SKILL.md Dispatch section).

Cost: the 202 `outputs:` lists were written as documentation; key names must match consumer input keys exactly, and some will not (execute-api-sequence returns `created_resources`, the skill table says `api_results`). The first contracts-verify run will surface mismatches as `route-producer-missing` or `produced-key-unconsumed`; those are real drift, fixed per skill. The current path-value match at :408-440 (`resolveInPhaseInputProvenance`) is replaced, not kept beside the key rule.

### Rejected

- A `source: produced` or `produced_by:` marker on each input entry. `source` already exists (contracts.ts:13, value `deliverable`). A hand-kept marker drifts from the route and is the kind of maintained stock the operator correction rejects; the route plus `outputs:` already hold the fact.
- Keep the current value-match provenance (validate-handoff-schema.ts:408-440) and extend it. It only fires for `type: path`, only against `outputs_written` file paths, and still requires the key to be present in the handoff (:1017-1020 fails on undefined before the forward-path branch). #180's keys are `object` and `string`, so it never applied.
- Read produced values from the deliverable directory instead (execute reads gtm-desired-state.json). Right for cross-phase files, and reads-declaration Taken 1a covers it, but it does not answer in-route produced values like `workspace_path`, which are API results, not files.
- Split the route so no produced value crosses a dispatch (execute-inputs fork option). Splitting is fine where branches differ, but it does not remove the class: any multi-entry route can still demand an inner value. The key rule removes it for every route.
- Fall back to the skill-level manifest when a subroutine has no `inputs` (:1326 `loadSubroutineInputs(...) || skillManifest`). This silently widens the demand set. A route entry without `inputs` contributes nothing; if it needs values, it declares them.

### Evidence

- validate-handoff-schema.ts:1319-1339 `resolveEffectiveInputManifest` unions all route entries' required, optional, variants, one_of. Practitioner, 2026-10-10.
- validate-handoff-schema.ts:1009-1020 `validateManifestInput` returns "Missing required input" when the value is undefined, before any provenance branch. Practitioner.
- validate-handoff-schema.ts:408-440 in-phase provenance: path type only, outputs_written only, value match. Practitioner.
- arch-create-analytics-config/SKILL.md `routes.execute` = execute-api-sequence, declined-import; execute-api-sequence.md:11-19 requires desired_state (object), workspace_path, container_path (string); workspace-resolver.md:23 and resolve-target.md `outputs:` produce them. Practitioner.
- 202 subroutine files declare `outputs:`; 65 of the 70 with `outputs_written` also have `outputs:`; 91 `outputs:` entries are `type: path`. Practitioner, counts 2026-10-10.
- 39 SKILL.md files carry the "when the resolved route carries no entries, local-plan" fallback. Practitioner.
- INTAKE #180 (Tamdoma/tamdoma-framework#180, 2026-10-06): "Internal values produced between subroutines are not handoff inputs." Practitioner report.
- Taken 4a: values created inside the route are checked only once they exist. Operator, 2026-10-10.

### Pitfalls

- Key name drift between producer `outputs:` and consumer `inputs:`. Removed by the static `route-producer-missing` finding on the first run; thereafter the finding blocks drift at merge.
- `outputs:` entries of `type: path` (91) overlap `outputs_written` paths (65 files have both). Removed by one rule: a value key pairs by key; a file pairs by `outputs_written.schema` plus `reads:` (reads-declaration Taken 1a). A `type: path` output whose file is not in `outputs_written` is a finding.
- Branch-absent values (declined branch has no `workspace_path`). Three mechanisms exist today: manifest `variants.when`, `skipped_phases` absent-by-decision (:1605-1620), and the provenance match. Removed by keeping only `variants.when` for branches; produced keys never reach the handoff, so they need no absence rule.
- Skill-manifest fallback at :1326 reintroduces skill-wide demands for entry files without `inputs`. Removed by dropping the `|| skillManifest` fallback in the same leaf.
- `verified_inputs` (orchestrator Step 1.5, input-resolution.md:18, invoke-contract.md:70) is an attestation list the orchestrator writes by hand while validatePathInput (:858-881) already checks existence itself. Once produced keys leave the manifest, the list covers only outside paths and duplicates the validator. Not in this fork's scope to remove; noted as a maintained stock.

## Q2 Static check of blueprint route references

### Pick

Every dispatch a blueprint makes is a frontmatter edge, and contracts-verify checks every edge. The existing check at contracts-verify.ts:785-793 (`phase-route-missing`, `phase-route-unknown`) already covers the phase's own `route:`. It missed #183 because that dispatch is prose: local-business-website.md:1203 "dispatch `deployment-bringup` with `deploy_action: review_deploy`", issued from phase site-client-review (skill dev-lens-connector) toward another phase's skill. Nothing in frontmatter names that edge.

- Add a phase field `dispatches:` (list of `{skill, route}`) for every dispatch the phase body issues beyond its own route, including fix loops. blueprint.schema.yaml phase item_fields gains it; checkPhaseRoutes walks it with the same two findings.
- Body net: a `route: x` token in the blueprint body whose `x` is not a route of a skill named in the same paragraph, or whose edge is not in frontmatter, fails `prose-route-undeclared`. Local-business-website has four such tokens today (:891, :953, :1205 twice) plus the deploy_action dispatch at :1203. This is a scan, not proof, same standing as the reads scan.
- Remove the runtime fallback that lets a routed skill run without a matching route: "When the resolved route carries no entries, use deploy_action to choose" (dev-cf-workers-deploy/SKILL.md:211) and the local-plan fallback in 39 skills. validate-handoff-schema.ts:1538-1545 already refuses a direct handoff with no route (`direct-route-required`); the skill-body fallback contradicts it.
- `deploy_action` and the route are two names for one choice (enum prep|bring_up|review_deploy|go_live at SKILL.md:19 vs routes prep, bring-up, go-live). The route selects the subroutine; the subroutine pins the action: bring-up.md:4-11 declares `deploy_action` with all four values and should declare only `bring_up`. Then `route: bring-up` with `deploy_action: review_deploy` is a manifest error, not a silent wrong run.

Reason: a reference that lives only in prose cannot be checked before merge; moving it into frontmatter is what makes "checked statically" true for all edges rather than for the one edge per phase that happens to be structured. Removing the fallback closes the runtime escape that let an undeclared route survive until a consumer repo hit it.

Cost: five prose dispatches in one blueprint become frontmatter; the body keeps its narrative but names routes only that frontmatter declares. 39 SKILL.md fallback paragraphs are deleted. dev-cf-workers-deploy gains a `review-deploy` route (review-deploy-route fork decides the form; this fork supplies the check that would have caught its absence).

### Rejected

- Add the route locally and stop (Stopsol fix). Fixes one edge; the next prose dispatch has the same hole.
- Scan prose only, no frontmatter field. The scan cannot tell which skill a `route:` token belongs to without a paragraph heuristic; the frontmatter field is the contract and the scan is the net.
- Make the orchestrator infer the route from `deploy_action` at dispatch. Keeps two names for one thing and moves the mismatch to runtime.
- Check routes only for LIVE_BLUEPRINTS (validate-producer-consumer-bindings.ts:14-18 pattern). contracts-verify already reads every blueprint and every extension manifest (contracts-verify.ts:1060-1084); keep that scope.

### Evidence

- contracts-verify.ts:785-793 checkPhaseRoutes: phase-route-missing, phase-route-unknown; :1084 runs it over all blueprint and extension phases. Practitioner.
- blueprint.schema.yaml phase item_fields: name, skill, checkpoint, actor, scope, parallelizable, parallel-with, inputs, route, repairs_with, browser_packs, invokes_blueprint. No dispatch list. Practitioner.
- local-business-website.md:249-254 site-client-review is skill dev-lens-connector, route site-review; :1203 prose dispatch of deployment-bringup with deploy_action review_deploy; :891, :953, :1205 prose `route: pull` and `route: resolve`. Practitioner.
- dev-cf-workers-deploy/SKILL.md routes: default, prep, bring-up, go-live; :19 deploy_action enum has four values; :211 action-to-subroutine fallback; subroutines/phases/review-deploy.md exists with no route. Practitioner.
- validate-handoff-schema.ts:1538-1545 direct-route-required, :1546-1550 phase-route-unknown at runtime. Practitioner.
- INTAKE #183 (2026-10-06): pretool rejected `route: review-deploy`; "The phase route bring-up would run phases/bring-up, not the review deploy." Practitioner report.
- Correction to an earlier C claim: the systems pass said blueprint route refs are unchecked by contracts-verify. They are checked for frontmatter `route:` only. The gap is prose dispatches and the skill-body fallback.

### Pitfalls

- Extension blueprints (emdash-cms attaches after site-client-review, :285-287) dispatch into the parent's skills. Removed by walking `dispatches:` in extension.yaml phases through the same readExtensionManifestPhases path (:736).
- A `dispatches:` entry can go stale when a skill renames a route. Removed by the same finding; it fails at merge, not in a consumer repo.
- Batch skills (`fm.batch`) have no routes and are skipped at :770. Removed by leaving batch dispatch to the existing batch validator; `dispatches:` entries naming a batch skill carry no route.
- Removing the local-plan fallback breaks skills whose routes are incomplete today. That is the point; the static check lists them before the fallback is removed, in one leaf.

## Taken 4a from the same declarations

- Outside check before any real change: every `reads:` entry (reads-declaration Taken 1a) whose writer is not an earlier entry of the same route is outside. The dispatch gate validates it against the named schema before the skill runs, and verifies the file exists. #177 (deploy-accounts.yaml missing `workers_dev_subdomain`, found one phase after the checkpoint) becomes a prep-dispatch refusal, because prep declares the registry read with the schema dev-cf-workers-deploy already imports (deploy-core.ts:89).
- Produced check once it exists: the consumer reads through the schema (Taken 1a) or receives a typed value from the producer. No step hook is needed in script-lane skills; the read is the check.
- Cross-phase order: a `reads:` whose writer is a different skill or a different phase is outside the route by definition. contracts-verify can add `read-before-write`: for each blueprint, the writer's skill and route must appear in an earlier phase than the reader's, or the file is declared operator-owned. This is the blueprint-level form of Taken 4a and costs one more walk over the same declarations.
- Not covered: outside state that is not a file. #178 (remote production branch behind local) is remote git state; #186 is site shape. These stay with a first route entry that checks before mutation, owned by their charts. The declaration grammar should not grow a `checks:` list to cover them.

## Questions the fork does not ask

- Q1 Does `deploy_action` survive as an input once routes select the subroutine, or does each phase subroutine pin its single value? (review-deploy-route fork touches this; the duplication is what let #183 run the wrong subroutine silently.)
- Q2 Is `verified_inputs` kept after produced keys leave the manifest, given the validator checks existence itself at :858-881?
- Q3 For single-entry routes (dev-build-emdash `convert: [convert]`), the route has no step boundary and the validator sees one step. Is the step structure inside the script (write-profile halting at step 1, #186) in scope for step checks, or only route entries?
- Q4 Do the 202 `outputs:` lists get the same schema-file treatment as `outputs_written` (the subroutine schema file from reads-declaration Taken 1a), so `inputs`, `outputs`, `outputs_written`, `reads` share one grammar?
- Q5 Does `read-before-write` across phases belong to this fork or to reads-declaration?
