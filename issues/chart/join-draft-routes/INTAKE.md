# Intake: join-draft-routes

## Scope
Join bring-up passes for a joining offer that is still a draft, while still proving the deploy reached the hub, so add-offer can go on to preview compare and publish. One standalone issue, completion owner for #120. Unblocks emdash-offer-join.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#120
- Operator: 2026-10-02 "Also, check the new issues that were just pulled. Let's chart them out so we can unblock the issues that are blocking currently", split answer "go"; 2026-10-02 "New issues have been pulled, we have to start charting immediately."

## Source: Tamdoma/tamdoma-framework#120
# Join bring-up requires 200 on the joining offer's routes, which return 404 until publish

Source: Tamdoma/tamdoma-framework#120
URL: https://github.com/Tamdoma/tamdoma-framework/issues/120

Unverified intake.

## Observation
In the emdash-offer-join U7 live run 2 (2026-10-02), join bring-up failed with `CUSTOM_DOMAIN_HTTP_FAILED` after 245.9 s. `runJoinBringUp` and `fetchJoinRouteStatuses` require 200 on the joining offer's routes. In the add-offer flow those routes return 404 until publish, because the kit pattern `pattern-emdash-offer-route.astro` returns 404 for a draft entry. Publish has to come after the bring-up, because the preview compare needs the deployed routes.

Live results:
- 404: `/autumn-promo`, `/autumn-promo/v/early`, `/autumn-promo/v/late` (the joining offer).
- 200: `/spring-sale`, `/spring-sale/v/alt`, and the setup page.

The routes were deployed (deployment `7790dcdd-f7ed-41b1-be78-58663647f4f8`, about 56 s after push). The seat's report marks this as R2/N5 confirmed.

## Location
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: `runJoinBringUp` (around line 1709) and `fetchJoinRouteStatuses` (around line 1470).
- Workflow: add-offer join bring-up on an EmDash hub.
- Merged owner leaf: `offer-join-deploy`.
- Evidence under `issues/open/emdash-cms/emdash-landing/emdash-offer-join/implementation/hub-run/`: `join-bring-up.log`, `join-spec-evidence/workers-deploy-error.json`, `workers-bring-up.json`.
- Report: `implementation/report.md`, finding M2.

## Reproduction
On a live EmDash hub, run add-offer `check`, `schema` and `routes`, push the approved static build to production, then run join bring-up for a new draft offer. Seen in U7 run 2. Frequency: Not provided.

## Expected behavior
Join bring-up can pass for a new offer that is not yet published, so add-offer can go on to preview compare and publish.

## Urgency
Blocks `emdash-offer-join` (failed at check.fix), including criteria 10 and 12 of its live U7 run, and leaves add-offer `publish` and `end-offer` unproven on a real hub. Workaround: Not provided.

## Source: operator 2026-10-02
Also, check the new issues that were just pulled. Let's chart them out so we can unblock the issues that are blocking currently

Split answer: "go" (A1 #119 handoff, A2 capture-hang next, A3 #120 chart, A4 prep-compare chart).

New issues have been pulled, we have to start charting immediately.

## Agent findings
- (A,B) deploy-core.ts puts the joining offer's routes in the required-200 set, and runJoinBringUp checks before publish. The kit pattern returns 404 for a non-public entry (pattern-emdash-offer-route.astro:35-56). The locked order is draft, deploy, signed preview compare, publish (emdash-offer-join design.md:232-244).
- (B) Owner: merged offer-join-deploy (issues/closed/landing-multi-offer). New fix leaf.
- (B) Marking the routes optional does not work: applyEmittedOptional promotes emitted optional routes back to required (deploy-core.ts:1458-1466), and it hides the check.
- (A) A missing EmDash route fell through to a 302 to /404 (emdash-offer-join design.md:157), so 404 vs 302 may separate deployed draft from not deployed. (B) A missing route may also 404 through the [slug] catch-all. Needs a live probe.
- Territory map shared with launch-removed-paths: ../launch-removed-paths/slots/map-B.md, map-merged.md, map-rebuttal-B.md.
