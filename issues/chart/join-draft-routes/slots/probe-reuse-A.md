# Probe reuse: A proposal

Operator 2026-10-02: "come up with an idea to eliminate that #120 test. We need to get rid of it."

Proposal: drop `redirect: "manual"` from Q2 2a. Bring-up keeps its existing fetch (default redirect following, same retries) and, in the declared draft stage, requires exactly 404 on each joining route. Then the brief names no new external operation, and U7 run 2 already is the recorded live call of exactly that operation:
- Command: run-bring-up.ts join handoff offer_slug=autumn-promo, started 2026-10-02T14:52:07Z, anonymous fetch from deploy-core fetchJoinRouteStatuses (emdash-offer-join implementation/hub-run/join-bring-up.log).
- Target: offer-test.tamdoma.ai, deployment 7790dcdd-f7ed-41b1-be78-58663647f4f8, candidate 9fecc4981dec073e0d486fc557984ec8ea39b035, joining entry a draft.
- Observed (join-spec-evidence/workers-bring-up.json): /autumn-promo, /autumn-promo/v/early, /autumn-promo/v/late 404. /spring-sale, /spring-sale/v/alt, /_emdash/admin/setup 200.
- Cleanup: hub deleted with listing proof (report.md:163-165).
- Limits: does not show whether a redirect happened before the 404, and does not separate a draft route from a missing route or binding. Both are already accepted in Q2 Taken (B1, B2): rendering is proven by add-offer's preview compare before publish.
The `join_stage` input is local contract with no external call.
