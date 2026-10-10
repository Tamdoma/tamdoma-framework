# Coverage merged notes (A,B)

Options
- O1 framework blueprints only, each proven through its real dispatch path; plus a read-only doctor over every Formspark workspace the token sees (plan, form count). Client sites untouched, rollout later chart. (A) Reason: no client install uses forms/formspark wiring today; existing client forms already exist, so there is nothing to set up. Cost: client sites keep hand-built forms.
- O2 O1 + named client installs adopted: existing form IDs recorded and verified by API read-back, no site code change. (B partial) Cost: per-client inventory and ownership confirmation.
- O3 O2 + rewire and redeploy client sites. (B notes as separate explicit deliverable) Cost: per-client builds, grants, deploys.
- B's pick: combination inventory (blueprints + approved provider bindings + named client installs), operator names the list; framework-only acceptable only as explicit choice. A's pick: O1.

Evidence
- (A,B) Blueprint reach: advertising landing (unbound + offer-bound), local/national/ecommerce website, global _template, offers on static and EmDash hubs, all via dev-build-astro page-assembly :200 and dev-assemble-batch dispatch.
- (A,B) Website blueprints (3) declare no form-ID source at all, though page-assembly requires form_id: a real gap the API closes.
- (B) technical-seo-fix reaches dev-build-astro only via targeted apply-change: must make zero Formspark calls. Satellites locked to no form.
- (B) offer-forms run-fixtures.ts models wiring, does not execute the agent subroutine.
- (A,B) Client installs: several transports (native POST, JSON, Worker forwarding); no forms.yaml found; provenance and deploy state unproven.
- (A) Operator mid-round: "is it possible to add the spam words filter through the api?" Yes: customSpamWords, comma-separated, 2560 chars, POST/PATCH.

Pitfalls
- (A,B) One fixture mistaken for all blueprints: one seeded consumer run per blueprint path including no-form control.
- (A,B) Token sees workspaces that are not this client's: visibility is not selection; binding fork.
- (B) Duplicate forms across offers/variants/reruns: two-offer run, rerun creates nothing.
- (B) Delivery claim: config read-back + deterministic tests = "configured, delivery unverified" under lock.

Differ
- Default when the operator does not name clients: A framework-only, B treat as unresolved and require list.
