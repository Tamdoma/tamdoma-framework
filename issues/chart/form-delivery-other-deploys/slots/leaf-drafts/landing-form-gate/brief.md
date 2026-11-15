# Brief: landing-form-gate

## What

The form-delivery check in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` stops depending on the workspace. `workspaceIsWebsite` is deleted, so every non-dry-run static deploy through `runBringUp`, `runReviewDeploy` and confirmed `runGoLive` runs `runFormDeliveryGate`, landing-pages projects included. Dry runs, unconfirmed go-live, join branches and the EmDash runtime stay as they are today. The deploy skill's text (`SKILL.md`, `subroutines/phases/bring-up.md`, `review-deploy.md`, `go-live.md`) stops saying the check covers only the website workspace.

The `advertising-landing-page` blueprint (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`) gains the `development-build-verify` phase after `development-forms-declaration` and before `development-render-verify`. It uses the same skill, scope, route and three inputs as the website blueprints, so a landing walk compiles its CSP from the declared forms before the build that ships.

## Why

The check only ran for the website workspace. A landing-pages deploy could ship a form whose post the page's own CSP blocks, and no step would see it. The landing blueprint also had no phase that compiles the CSP from `forms.yaml` before the build. Turning the check on without that phase would leave a halt with no fix in the lane (signposts 4a, 7a).

## Done-criteria

1. A non-dry-run static `bring_up`, `review_deploy` and confirmed `go_live` of a project whose config sits under `.spec/workspaces/landing-pages/` run the form check. A failing report halts `FORM_DELIVERY_FAILED`. On `bring_up` and `review_deploy` the halt comes before any Wrangler, remote or config-write call. On confirmed `go_live` it comes before review-off and any DNS change, and the existing DNS preview read still comes first. A passing report lets the run continue to its next step. (A,B,C,D)
2. Dry-run deploys, unconfirmed `go_live` and EmDash-runtime deploys never run the check, in any workspace. Website-workspace deploys behave as they do today.
3. `deploy-core.ts` has no workspace condition on the form check, and no deploy skill text limits the check to the website workspace.
4. The `advertising-landing-page` blueprint dispatches `development-build-verify` (dev-build-astro, scope and route `build-verify`, inputs `forms_path`, `analytics_config_path`, `font_delivery_path` at the website blueprints' paths) after `development-forms-declaration` and before `development-render-verify`. The handoff-schema validation admits the new phase's dispatched handoff, and the blueprint's phase list, Phase Index and any handoff contract rows agree on the new order. (A,B,D)
