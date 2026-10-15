# Slot B: review deploy route

## 1. Pick, reason and cost

Add one explicit route to `dev-cf-workers-deploy/SKILL.md`:

```yaml
review-deploy:
  - phases/review-deploy
```

Keep the existing normal `deployment-bringup` phase route `bring-up`. In both site-client-review instructions, explicitly supply the top-level handoff override `route: review-deploy` together with `inputs.deploy_action: review_deploy`. This selects the existing procedure and runner without changing normal first bring-up, default routing, or review-off ownership. Cost: callers must supply the matching route and action, as they already do for the other named routes.

A route selects an ordered list of subroutine procedures. The skill says nonempty entries execute exactly in order (`SKILL.md:211-215`), and `phases/review-deploy.md:29` directs the agent to `scripts/run-review-deploy.ts`. The route is not itself a TypeScript mode switch. `run-review-deploy.ts:3-5` invokes `runReviewDeploy`; `deploy-core.ts:206-209` requires the handoff action to be `review_deploy`. Likewise, the bring-up runner rejects that action (`deploy-core.ts:194-197`). The action selects the required input branch and identifies the requested operation, while the chosen runner validates it. Supplying the action alone does not replace a nonempty resolved route.

For the first pass, the dispatch keeps the existing blueprint and phase identity and supplies this fragment inside a complete handoff:

```yaml
skill: dev-cf-workers-deploy
phase: deployment-bringup
route: review-deploy
inputs:
  deploy_action: review_deploy
  project_root: <existing project root>
  project_config_path: <existing deploy config>
  registry_path: <existing registry>
  affected_files: []
```

An empty first-pass `affected_files` is appropriate when no new source edits need committing. Include exact project-relative paths if that pass does have source edits. The runner always includes its config and installed review files in the commit scope (`deploy-core.ts:2114-2123`). Keep the handoff's required objective, blueprint identity and output paths too. This fragment is not a complete runnable handoff.

For each fix loop: pull annotations, run the declared assembly repair, then dispatch the same earlier phase with the same explicit route/action and `affected_files` containing the repair's exact source paths. After successful review deployment and site/widget proof, resolve the annotations using that evidence. Leave the main `site-client-review` phase assigned to `dev-lens-connector` and route `site-review`.

## 2. Rejected options

- **Reuse `bring-up` and change only `deploy_action`:** loads the wrong procedure and directs execution to a runner that requires `bring_up`.
- **An empty `review-deploy: []` route:** would delegate planning to the skill body even though an exact existing procedure already expresses the action. It adds agent choice without solving another requirement.
- **Append review deploy to default or bring-up:** makes unrelated dispatches execute an additional action, rather than exposing a separately requested action.
- **Replace the blueprint's normal bring-up route with review-deploy:** breaks the initial infrastructure setup required before review deployment.
- **A new wrapper skill, script mode or general route/action registry:** duplicates the existing review runner and route mechanism. No such abstraction is needed for #183.

## 3. Evidence

Read 2026-10-15. Paths below are relative to the repository root.

- **operator:** `issues/chart/workers-deploy-run/INTAKE.md:89-115`. The real first-pass dispatch fails with `phase-route-unknown`; the reported local repair adds the exact route above.
- **operator:** `issues/chart/shared-contracts/forks/systemic-structure.md`, Taken 1a–4a. Keep the concrete route fix here, reuse shared boundary checks, and prove inputs before mutation. No new registry.
- **operator:** `issues/chart/workers-deploy-run/forks/remote-source-proof.md`, Taken Q1/Q2. Normal static bring-up now owns push and remote/build commit proof. This does not turn review deployment into bring-up or change its runner.
- **better-than-training:** `.claude/skills/dev-cf-workers-deploy/SKILL.md:160-170,203,211-215,223-249`. The review procedure exists, its named route does not, and ordered routes govern procedure selection.
- **better-than-training:** `.claude/hooks/validation/validate-handoff-schema.ts:1535-1548`. A top-level handoff route is passed as the override to route resolution; an undeclared selected route fails admission.
- **better-than-training:** `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md:29`, `scripts/run-review-deploy.ts:3-5`, `scripts/deploy-core.ts:194-209`. The selected procedure names its runner, which independently requires the matching action.
- **better-than-training:** `.claude/workspaces/website/blueprints/local-business-website.md:229-233,249-254,1203-1207`. Normal bring-up and the Lens review phase already have valid routes. First-pass and fix-loop prose names the review action but omits the route override.
- **better-than-training:** `.claude/hooks/tests/contracts-verify.test.ts:796-809`. Static validation already tests unknown routes on declared blueprint phases. That alone does not cover the review override in prose.

## 4. Pitfalls and what removes them

- **The route exists but callers inherit bring-up:** add `route: review-deploy` explicitly to both first-pass and fix-loop dispatch instructions. Exercise both representative handoffs through the real route/schema boundary with the real skill declaration.
- **A static check passes while #183 remains:** require an offline regression proof of the actual review dispatch, asserting admission and resolution to `phases/review-deploy`. Removing the route must fail that proof before deployment. Also validate that the route's target document exists. A generic scan of phase routes alone cannot catch this missing override because `deployment-bringup.route` is valid today.
- **The forthcoming shared static checker cannot see the prose dispatch:** its contract must cover secondary handoff route references, not just each phase's default route. Reuse a supported structured dispatch declaration if available. Do not parse exact prose wording or invent a second route registry in this leaf. Until the shared declaration shape is settled, the concrete offline handoff regression test is the check for #183, not a claim of generic prose validation.
- **Review-off runs during review:** keep the route to the single enable/refresh procedure. Its existing contract explicitly reserves disable for confirmed go-live (`subroutines/phases/review-deploy.md:29`).
- **First pass invents source edits just to satisfy an input:** supply an empty array when appropriate. Fix loops list only their actual repaired source files, preserving the runner's declared commit scope.

## 5. Missing question

Where will the shared step-checks work declare and validate secondary dispatch overrides such as this review call? Validating only top-level blueprint phase routes will not prevent #183 from recurring. This is a shared checker coverage question, not a reason to widen the concrete route fix into a new framework here.
