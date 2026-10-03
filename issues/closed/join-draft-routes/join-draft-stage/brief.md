# Brief: join-draft-stage

## What
Join bring-up (`runJoinBringUp` and `fetchJoinRouteStatuses` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, about lines 1455-1768) accepts a new optional bring_up handoff input `join_stage: "draft"`. With it, each of the joining offer's routes must answer exactly 404, and every other route in the join set (other offers' routes, liveness routes, emitted optional routes) keeps its current rule. Without it, bring-up behaves exactly as today. The input is valid only on a join bring_up with `offer_slug` whose project config has `worker.runtime: emdash`. Any other use halts with `INVALID_HANDOFF` before any deployment poll or route fetch. Network errors in the route check keep the URL and the error message in the warning and the failure detail.

## Why
On an EmDash hub, add-offer deploys the joining offer's route code while its entry is still a draft, then runs the signed preview compare and publishes. The kit route returns 404 for a draft (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-offer-route.astro:35-57`), so today's required-200 check fails every EmDash add-offer at bring-up (#120, emdash-offer-join U7 run 2, `CUSTOM_DOMAIN_HTTP_FAILED`). This blocks emdash-offer-join.

## Done-criteria
1. A test runs join bring-up with `join_stage: "draft"` on an EmDash join where the joining routes answer 404 and the other routes answer 200. Bring-up passes, and its evidence records `join_stage: "draft"` and every route status.
2. A test runs the same draft-stage bring-up with one joining route answering 200. Bring-up halts `CUSTOM_DOMAIN_HTTP_FAILED` naming that URL and status.
3. A test runs the draft-stage bring-up with a running offer route answering 404 (or 500). Bring-up halts `CUSTOM_DOMAIN_HTTP_FAILED` naming that URL.
4. Tests show `join_stage: "draft"` halts `INVALID_HANDOFF` before any deployment poll or fetch when (a) `offer_slug` is absent, (b) the project runtime is not `emdash`, (c) the value is not `"draft"`. The handoff schema rejects (c) too.
5. A test runs bring-up without `join_stage` on an EmDash join whose joining routes answer 404. Bring-up halts `CUSTOM_DOMAIN_HTTP_FAILED` as today. The existing join bring_up and go-live tests in `test/deploy-core.test.ts` pass unchanged.
6. A test makes one route's fetch throw a network error. The failure detail and the `join_route_check_failed` warning carry the URL and the error message.
7. Every command in `issues/config.yaml` `checks` passes.

Credentials: none. The tests use local stand-ins for the hub. The leaf calls no outside service.
