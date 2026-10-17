# Brief: review-deploy-route

## What
Give dev-cf-workers-deploy a declared route to its review deploy, and make admission refuse a route paired with another action:
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` routes gain `review-deploy: [phases/review-deploy]` and lose the unused `default` route. The skill-level `deploy_action` enum stays `[prep, bring_up, review_deploy, go_live]`.
- Each phase procedure accepts only its own action: `subroutines/prep/emit-deploy-config.md` `[prep]`, `subroutines/phases/bring-up.md` `[bring_up]`, `subroutines/phases/go-live.md` `[go_live]`, and `subroutines/phases/review-deploy.md` gains a required `deploy_action` enum `[review_deploy]`.
- Both site-client-review dispatches in `.claude/workspaces/website/blueprints/local-business-website.md` (first pass and fix loop) state `route: review-deploy`, `inputs.deploy_action: review_deploy` and `affected_files` (`[]` on the first pass, the repaired source paths in the fix loop).
- This skill's handoff test fixtures that send `route: 'default'` move to the route that matches their action.

## Why
Tamdoma/tamdoma-framework#183: the skill declares the review-deploy procedure and the `review_deploy` action, but no route reaches them, so the blueprint's review deploy is refused with `phase-route-unknown` on the first pass and every fix-loop round of site-client-review. Consumers patch the route in locally. Nothing today refuses a handoff that pairs one route with another action's inputs.

## Done-criteria
1. A site-client-review handoff for dev-cf-workers-deploy with `route: review-deploy`, `deploy_action: review_deploy` and `affected_files: []`, checked against the live SKILL.md routes, is admitted and resolves to exactly `[phases/review-deploy]`. With that route deleted or misspelled in the skill, the same handoff fails `phase-route-unknown`.
2. At handoff admission each of the routes `prep`, `bring-up`, `review-deploy` and `go-live` passes with its own `deploy_action`, and `route: bring-up` with `deploy_action: review_deploy` is refused with the enum error before any deploy script runs.
3. A dev-cf-workers-deploy handoff with `route: default` is refused with `phase-route-unknown`. Other skills that declare `default` keep accepting it.
4. Both site-client-review dispatch instructions in the local-business-website blueprint name `route: review-deploy`, `deploy_action: review_deploy` and `affected_files`.
