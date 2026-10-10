# Intake: workers-deploy-run

## Scope
A website blueprint run goes from deployment-prep through bring-up to the client review deploy without a halt, crash or hand edit: prep and bring-up accept the same inputs and registry, bring-up knows the production source is on the remote before any Cloudflare change, and site-client-review can dispatch its review deploy.

Grouping approved by operator 2026-10-10 ("1a").

## Provenance
- GitHub: Tamdoma/tamdoma-framework#176
- GitHub: Tamdoma/tamdoma-framework#177
- GitHub: Tamdoma/tamdoma-framework#178
- GitHub: Tamdoma/tamdoma-framework#183
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#176
# dev-cf-workers-deploy prep rejects subdirectory-relative output_dir that deployment-intake seeds

Source: Tamdoma/tamdoma-framework#176
URL: https://github.com/Tamdoma/tamdoma-framework/issues/176

Unverified intake.

## Observation
`dev-cf-workers-deploy` prep halted with `INVALID_CONFIG: output_dir must resolve inside repo_subdirectory` when the handoff had `output_dir: "dist"` and `repo_subdirectory: "website"`. Prep only accepts `output_dir` relative to the repo root (`"website/dist"`), and then writes `assets.directory: "dist"` relative to the subdirectory. The deployment-intake seed in `.spec/workspaces/website/infrastructure/deploy.yaml` had `output_dir: dist` beside `repo_subdirectory: website`, which is the form prep rejects. The input description ("static-assets directory inside the connected repo clone; prep emits wrangler assets.directory relative to repo_subdirectory") does not say which base is expected, and the quickref example uses `repo_subdirectory: /`, where both readings give the same answer.

## Location
Stopsol, blueprint local-business-website, phase deployment-prep, 2026-10-06. `dev-cf-workers-deploy` `subroutines/prep/emit-deploy-config.md` (`output_dir` input), `kit/quickref.md`, and the deployment-intake seed of deploy.yaml.

## Reproduction
Seed deploy.yaml with `repo_subdirectory: website` and `output_dir: dist`, then run prep with the same values in the handoff. Every time.

## Expected behavior
One documented base for `output_dir`, which intake seeds and prep accepts the same way, or prep accepts the subdirectory-relative form it then writes to wrangler.

## Urgency
Low. One halted prep run per project with a site subdirectory. Workaround: pass `output_dir` relative to the repo root (`website/dist`).

## Source: Tamdoma/tamdoma-framework#177
# Deploy registry missing workers_dev_subdomain passes prep and the checkpoint, then crashes bring-up untyped

Source: Tamdoma/tamdoma-framework#177
URL: https://github.com/Tamdoma/tamdoma-framework/issues/177

Unverified intake.

## Observation
`dev-cf-workers-deploy` bring-up crashed at preflight with an uncaught error: `deploy-accounts.yaml schema validation failed: data/accounts/0 must have required property 'workers_dev_subdomain'`. Three earlier steps used the same registry without complaint: deployment-intake, prep (which wrote `worker.workers_dev_url` into deploy.yaml) and a successful prep run. The first check of the required field happens one phase later, after the operator has already approved the deployment-prep checkpoint. The crash also left no typed `workers-deploy-error.json` evidence. The only error file in the log folder was the stale one from an earlier prep halt, which misleads diagnosis.

## Location
Stopsol, blueprint local-business-website, phase deployment-bringup, 2026-10-06. `.spec/shared/infrastructure/deploy-accounts.yaml` (owned by `dev-cf-workers-setup`), `dev-cf-workers-deploy/scripts/deploy-core.ts` preflight, and the prep handoff `workers_dev_url` input.

## Reproduction
Register an account without `workers_dev_subdomain`, run prep with a `workers_dev_url`, approve the checkpoint, then run bring-up. Every time.

## Expected behavior
Prep validates the registry with the same schema as bring-up, and checks that `workers_dev_url` matches `<worker>.<workers_dev_subdomain>.workers.dev`. Schema failures halt as typed `INVALID_CONFIG` evidence, which replaces any stale error file.

## Urgency
Medium. Costs one failed phase and a manual registry edit after the checkpoint. Workaround: add `workers_dev_subdomain` from `GET /accounts/{id}/workers/subdomain` and rerun bring-up.

## Source: Tamdoma/tamdoma-framework#178
# Static bring-up does not verify the production branch is pushed; fails late at build poll

Source: Tamdoma/tamdoma-framework#178
URL: https://github.com/Tamdoma/tamdoma-framework/issues/178

Unverified intake.

## Observation
Static bring-up assumes the operator already pushed (`builds-wiring.md`: "Do not create the repository or perform the first push"), but preflight never checks this. In Stopsol, origin `main` was 14 commits behind local `main` and had no `website/` directory. Bring-up created the Worker and the Builds triggers, and the run failed only at the first build poll with `BUILD_POLL_FAILED` ("root directory not found" in the Cloudflare build log). The blueprint's step commits are local, so in a blueprint run the remote is always behind unless someone pushes by hand. Nothing in deployment-prep or its checkpoint says a push is required.

## Location
Stopsol, blueprint local-business-website, phase deployment-bringup, 2026-10-06. `dev-cf-workers-deploy` `subroutines/validation/preflight.md` and `subroutines/connectors/builds-wiring.md`, and the static bring-up in `scripts/deploy-core.ts`.

## Reproduction
Run a blueprint through deployment-prep without pushing the step commits, then run bring-up. Every time the remote production branch does not contain `repo_subdirectory`.

## Expected behavior
Preflight checks that the remote production branch contains `repo_subdirectory` at the local HEAD commit and halts with a typed code before any Cloudflare change. Or bring-up pushes the production branch itself, as `review_deploy` and `go_live` already do through the configured `origin`.

## Urgency
Low to medium. One failed build and a half-wired Worker per project. Workaround: `git push origin main` before bring-up.

## Source: Tamdoma/tamdoma-framework#183
# dev-cf-workers-deploy has no route to phases/review-deploy, so site-client-review cannot dispatch its review deploy

Source: Tamdoma/tamdoma-framework#183
URL: https://github.com/Tamdoma/tamdoma-framework/issues/183

Unverified intake.

## Observation
`dev-cf-workers-deploy` declares the subroutine `phases/review-deploy` and the `review_deploy` deploy action, but its `routes:` block has no route that reaches it. Declared routes are `default` (prep, bring-up, go-live), `prep`, `bring-up` and `go-live`. The `local-business-website` blueprint, phase `site-client-review`, says to "dispatch `deployment-bringup` with `deploy_action: review_deploy`". A handoff with `route: review-deploy` is rejected by pretool-skill:

`phase-route-unknown: route review-deploy is not declared in dev-cf-workers-deploy routes (declared: default, prep, bring-up, go-live)`

The phase route `bring-up` would run `phases/bring-up`, not the review deploy.

Local fix applied in Stopsol: added `review-deploy: [phases/review-deploy]` to the routes block of `.claude/skills/dev-cf-workers-deploy/SKILL.md`.

## Location
Stopsol consumer repo, blueprint `local-business-website`, phase `site-client-review` (index 44), first pass, 2026-10-06. Skill `.claude/skills/dev-cf-workers-deploy/SKILL.md` routes block.

## Reproduction
1. Reach phase `site-client-review`.
2. Write a handoff for skill `dev-cf-workers-deploy`, phase `deployment-bringup`, `inputs.deploy_action: review_deploy`, `route: review-deploy`.
3. Invoke the skill. pretool-skill blocks with `phase-route-unknown`. Every time.

## Expected behavior
The blueprint's review deploy dispatch resolves to `phases/review-deploy` through a declared route.

## Urgency
Blocks the first pass and every fix-loop round of `site-client-review`. Workaround: add the route locally as above.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).
