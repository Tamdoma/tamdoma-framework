# Design: join-draft-stage

## Binding decisions, verbatim
From `issues/chart/join-draft-routes/forks/draft-readiness.md`, Taken, operator 2026-10-02 "01a | 02a | ok":
- Q1 1a: optional `join_stage: "draft"` on join bring_up, valid only with `offer_slug` and `worker.runtime: emdash`. Absent keeps today's checks for every caller. No authenticated entry read (B's extra declined), so the check is anonymous visibility only (B1). Foreclosed: 1b runtime inference.
- Q2 2a: every joining route answers exactly 404 to an anonymous GET. Running offers, setup and liveness stay 200. Existing optional-route policy kept. Joining-route deployment and rendering stay unproven until add-offer's preview compare, which blocks before publish (B2, recorded at B's request). Foreclosed: 2b signed preview in bring-up, 2c skip.

Operator 2026-10-02 "come up with an idea to eliminate that #120 test. We need to get rid of it.":
- 2a narrowed: drop `redirect: "manual"`. Bring-up keeps its existing fetch and, in the draft stage, requires exactly 404 on each joining route. The brief then names no new external operation.
- Recorded probe: U7 run 2 join bring-up (below). The never-deployed path is removed from the probe: no contract line depends on it.

Excluded: joining routes are never moved into `optional_routes` (applyEmittedOptional promotes emitted optional routes back to required, deploy-core.ts:1462-1468). Join prep's unchanged-output gate is #121's leaf `emdash-prep-refusal`, not this one.

## Standing design
Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- No vanity tests: criteria 1-6 each prove the new rule, a refusal, or that today's behavior is kept.
- Cheapest sufficient test: `deploy-core.test.ts` join bring-up tests with local stand-ins for the Cloudflare, GitHub and route responses, as the existing join bring_up tests do (for example "join bring_up fails an emitted privacy page answering 404"). No live hub run: the live behavior is already recorded.
- The bug is fixed with a fail-first test: criterion 1 fails on the current code.

## Leaf architecture
- Owned: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (join route rule, `fetchJoinRouteStatuses`, `runJoinBringUp`, bring-up evidence), `scripts/libraries/contracts.ts` (bring_up handoff type, bring-up evidence type), `data/deploy-handoff.schema.json` (bring_up branch, about lines 106-120), the deploy-log schema entry for bring-up evidence if it validates fields, `test/deploy-core.test.ts`, and the skill's docs that list bring_up inputs.
- Interface: bring_up handoff input `join_stage?: "draft"`. Evidence `workers-bring-up.json` gains `join_stage` when set, and keeps `route_statuses`.
- Route rule: each route in the join set carries one expectation: `200` (required), `200 or 404` (un-emitted optional, unchanged), or `404` (joining offer route in the draft stage). A route passes only when its last observed status matches. The retry loop, its count and its waits are unchanged.
- Joining routes are the routes of the joining offer's `offers.yaml` entry (`entry.routes`). Its `optional_routes` keep the existing optional policy.
- Validation happens at the top of `runJoinBringUp` (or the handoff check that routes to it), before `assertCandidateIsHead` and before `pollJoinDeployment`.
- Network errors: the fetch failure is kept as the observed result with its message, never replaced by `status 0` alone. No broad catch that turns other errors into a status, no new timer.
- Kept: deployment poll, both head checks, `persistLiveCommit`, `CUSTOM_DOMAIN_HTTP_FAILED`, go-live (`runJoinGoLive`) unchanged, every caller without `join_stage` unchanged.
- Consumer: emdash-offer-join's add-offer flow passes `join_stage: "draft"` on its bring-up handoff. That change belongs to emdash-offer-join at its check.fix, not here.
- Known limits: a 404 does not separate a draft entry from a missing route file or entry binding. Rendering is proven by add-offer's preview compare before publish. Redirects are followed as today, so a redirect that ends in 404 also counts as 404.
- Excluded: every file under `issues/`, `.claude/skills/dev-build-emdash/`, the kit, join prep, live deploys.

## Probes on record
`issues/chart/join-draft-routes/forks/draft-readiness.md`, Taken: U7 run 2 join bring-up, 2026-10-02T14:52:07Z, anonymous fetch from `fetchJoinRouteStatuses`, offer-test.tamdoma.ai, deployment 7790dcdd-f7ed-41b1-be78-58663647f4f8, candidate 9fecc4981dec073e0d486fc557984ec8ea39b035, joining entry a draft: `/autumn-promo`, `/autumn-promo/v/early`, `/autumn-promo/v/late` 404; `/spring-sale`, `/spring-sale/v/alt`, `/_emdash/admin/setup` 200.
