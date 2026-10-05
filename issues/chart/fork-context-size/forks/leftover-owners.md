# Fork: leftover owners (N3, N4, analytics)

Moved from Fog 2026-10-04. Under 5a every phase must name a route and the commit check refuses a routeless phase, so each item below blocks that check or leaves a job with no owner. The implementer would otherwise guess.

## Questions
- Q24 (was N3, Z2) journey-strategy-audit phase `r0-substrate-verify` (test-verify, `scope: substrate-coverage`, R0 checkpoint) has no route, and test-verify has no substrate subroutine. The blueprint says "No fabricated verifier subroutines are declared; verification intent lives in this body and the skill resolves it at execution time" (`journey-strategy-audit.md:188`). Today it gets test-verify `default` (render, image, meta, nav coverage). What route does it name?
- Q25 (was N4) fixture-extension-proof inserted phase `fixture-evidence-review` (test-verify, checkpoint, no inputs, no route). What route does it name, given 23a (the fixture claims only inserted phases with routes)?
- Q26 (was fog "who mounts Analytics.astro") dev-build-astro route `analytics: [analytics/apply-config]` is used by no blueprint phase. apply-config creates and mounts `src/components/Analytics.astro` by invoking `analytics/consent-lifecycle` and `analytics/gtm` or `analytics/ga4-direct` (`apply-config.md:176-204`), which the route does not deliver. The blueprint's page-assembly description says it implements analytics and carries `analytics_config_path`. The blueprint analytics-apply phases run arch-create-analytics-config (`preflight`, `execute` = provider API), not the site component. D&R ran apply-config by hand in page-assembly-prep. Which phase owns it, and is the route completed?

## Carries
- 5a (every phase names a route), 9a (one owner phase per job, shared-file jobs in phases that run alone, Layouts in page-assembly-prep), 20a/21a, 22a/23a.

## Round (2026-10-04)

Views: slots/left-A.md, left-B.md, left-C.md. Merge and rebuttals: slots/left-merged.md, left-rebuttal-B.md, left-rebuttal-C.md.

Presented: Q24 (24a new `substrate-coverage` route and verifier), Q25 (25a `invariant-adherence`), Q26 (26a page-assembly-prep after layouts owns the analytics site component), Q27 route shape (27a four entries with provider guards and one boilerplate rule; 27b fold into apply-config; 27c provider routes), Q28 missing ID at prep (28a install null-gated, ID write is its own issue; 28b prep requires a valid ID or halts; 28c separate install phase after execute).

## Answer, part 1 (2026-10-04)

Operator: "24a | 25a | 26 - Analytics is usually added after the website goes live. Check that statement, because your answer mabe doesn't make sense? Challenge me, maybe I just don't understand it | 27a | 28 - look at my 26 question"

- 24a: test-verify route `substrate-coverage` = `[verify/substrate-coverage]`, content per left-merged "After rebuttals" X1. `r0-substrate-verify` names it. Fix `journey-strategy-audit.md:188,378` and `test-audit-journey-strategy/SKILL.md:262`.
- 25a: `fixture-evidence-review` names `route: invariant-adherence`, one injector test asserts it. Docs claim structural route resolution only.
- 27a: four entries in the analytics job, each provider file opens with a written guard on `container.type` that ends the step as not applicable and logs it. One sentence in `common-boilerplate.md:87`: an entry may end itself through its own written guard and must log that. Covers 9a `setup` and `prep/offer-reservation`.
- 26, 28: reopened by the operator. Checked against the blueprint (see Recheck).

## Recheck of 26/28 (2026-10-04)

- local-business-website order: page-assembly-prep (:157) ... render-verify (:181), seo-validation (:187), deployment-prep (:194), deployment-bringup (:199, site up on `workers.dev`, push-to-build wired), analytics-apply-preflight (:204, validation "User confirmed website is live at production URL", :1433), analytics-apply-execute (:211, creates GTM/GA4 via API), site-client-review (:218), deployment-go-live (:224, custom domain).
- So the GTM/GA4 accounts and the real ID are created after the site is up on its preview address and before the custom-domain cutover. The operator's statement holds for the ID.
- The tracking code still lives in the site files (`Analytics.astro`, BaseLayout mount), so adding it later means one edit and a push, which Workers Builds rebuilds.
- `execute-api-sequence.md` does not write `outputs.json` (B), so the site step cannot read the new ID automatically today.
- Page markup for events (`data-track-cta`, `gtm.md:221-229`) is independent of the ID.

## Answer, part 2 (2026-10-04)

Operator, after the recheck and two clarifying questions ("what do you mean by 'site rebuilds'", "the 'site rebuilds' here is adding a script to the baselayout component or something, right?"): "yeah, ok then let's do the new recommendation and move on".

- 26b: a new blueprint phase right after `analytics-apply-execute` and before `site-client-review` installs the analytics site code and the real public ID in one step: `Analytics.astro`, consent code, BaseLayout `<head>` mount, `src/data/analytics.public.json`. The push rebuilds the preview through Workers Builds. The step runs its own consent check. page-assembly-prep does not carry analytics, and page-assembly prose drops analytics duties. The execute step must record the public ID where the install step reads it (`execute-api-sequence.md` writes no `outputs.json` today). Existing containers (advertising-landing-page) read the ID from the operator's integrations file.
- Q28 dropped: the ID exists when the code goes in.
- Reason: the ID only exists after the provider accounts are created on the preview URL. One job at the point its inputs exist, instead of a silent install plus a separate ID task.

## Final-shape check of 26b (2026-10-04)

Sources: slots/left-final-B.md, slots/left-final-C.md. 24a, 25a, 27a: no problems (C). Shape fixes accepted (A):
- Position: right after `analytics-apply-execute` in all four blueprints. Only local-business has `site-client-review`. Advertising: before `analytics-apply-verify`, which checks live tracking (`offer-import-verify.md:28-35,63-76`). emdash-cms attaches "after analytics-apply-execute" in national-brand, ecommerce and advertising: its attach point moves to after the new phase (B,C).
- ID record: the `execute` route gains `api/resolve-target` (produces the public IDs, `resolve-target.md:109,160`) and `output/write-deliverables` (writes `outputs.json`, `write-deliverables.md:141-157`). The gate `analytics-apply-output` already expects it (`verify-analytics-apply.js:93`). apply-config's ladder: `outputs.json`, then `analytics-apply-branch.json` / integrations ID, then committed sink (C P3, P4, B F3).
- Declined branch: when analytics is declined and no ID exists, the phase ends as not applicable under the 27a guard rule. No prompt, no failure. An elected install requires a valid ID (B F4, C P4).
- Bound offer runs: the phase ends as not applicable (hub owns BaseLayout, 16a). The per-offer privacy page stays in page assembly (C P5).
- apply-config is restructured for 27a: no nested invocation, final installation verification after consent and the applicable provider (B F5).
- The phase builds locally after install, then runs `verify-consent-lifecycle.js` and `verify-analytics-id.js` on the fresh build, then verifies the rebuilt preview (B F6, C P7).
- Event markup (`data-track-cta`, `data-cta-location`, `gtm.md:219-229`): one rule in component-build, read from `analytics_config_path` (C P6).
- Contract rows `local-business-website.md:1502-1503` and equivalents re-pair around the new phase. The install handoff carries dev-build-astro's required website inputs (`SKILL.md:113-127`) (C P9).
- Open: who publishes (Q29).

## Q29 round (2026-10-04)

Sources: slots/left-publish-request.md, left-publish-B.md, left-publish-C.md, left-publish-rebuttal-B.md, left-publish-rebuttal-C.md.

- (A,B,C) 29c: move `analytics-apply-preflight` and `analytics-apply-execute` before `page-assembly-prep` (local-business after `deployment-intake`, national-brand and ecommerce after `analytics-config`). GA4 `defaultUri` = the production URL. page-assembly-prep installs the analytics code with the real ID after layouts (single BaseLayout writer, 9a). Existing render, SEO and post-build checks see it, bring-up's first push publishes it. No install or publish phase.
- Evidence: preflight is `[api/check-credentials]` (env vars, integrations file). Execute uses the URL once, as `defaultUri` (`resolve-target.md:172`). The "live" criterion (`local-business-website.md:1433`) comes from optional GSC verification (`:1164`), whose subroutine is in no route, and contradicts its own `workers.dev` input (`:1428`).
- Cost (B, C agrees): national-brand and ecommerce must record an operator-confirmed production URL before the moved phases. local-business has it at `deployment-intake` (`:949,970-971`). `site_url` is optional in dev-build-astro (`SKILL.md:76-78`).
- emdash-cms attach in national-brand and ecommerce retargets to after `deployment-bringup`. local-business keeps its attach after `site-client-review`.
- Landing page: order unchanged. Its analytics phases are console imports into a shared container. The ID comes from the integrations file before the build (`advertising-landing-page.md:902-960,915`).
- Remove the `:1433` criterion and `:1164` prerequisite. Gate `analytics-apply-output` and contract rows move with the phases.
- Risk (C P7): real Google resources are created before the client sees the site.
- (C) Do not mix 29a and 29c across blueprints.
- Final-shape fixes that still hold: execute route gains `api/resolve-target` and `output/write-deliverables`; ladder reads `outputs.json`, then branch artifact/integrations ID, then sink; declined with no ID ends as not applicable; bound offers not applicable; apply-config restructured for 27a; event markup rule in component-build. Superseded by 29c: the install-phase position, its own build and checks, the emdash move to "after the new phase".

Presented: Q29 (29c consensus, 29a fallback). It replaces 26b if taken.

## Answer, part 3 (2026-10-04)

Operator, after asking whether the URL in GTM settings matters and how it fits the early code install, then "Consult with the consultant slots about this. I need the simplest, most elegant solution": "29c | 30a".

- 29c: as in the Q29 round above. Replaces 26b. Moving preflight and execute before page-assembly-prep, production URL as GA4 `defaultUri`, install with the real ID in page-assembly-prep after layouts, the listed cost, risk and surviving fixes.
- 30a: no preview-traffic handling. No host check in site code, no GTM trigger condition, no build switch, no GA4 filter step. Reports are read from launch day.
- Evidence (slots/host-merged.md, A,B,C): GTM sends no URL and GA4 `defaultUri` is an editable label, so an early production URL is safe. Preview visits are already counted today because execute precedes `site-client-review`. A site-side host rule can silently drop real visits (www vs apex) and stops the offer check when its `live_url` is workers.dev. GA4's hostname exclude filter (`contains workers.dev`) stays an optional manual step the operator can add on any later day.
- Reason: the exposure exists today, is small and dated before launch, and every guard adds a way to lose real data.

## Answer, Q38-Q40 (2026-10-05)

Operator, Q38: "38 - this is a manual step, the operator will always create the GA account manually, and give the measurement ID. That measurement ID is used to create the JSON object for the GTM import which is done today I believe?"
Operator: "39a | 40a | challenge: look at the merge that happened on September 18th when we actually created the proper json export format."

- Q38 recheck (A): the declined branch works in code. D&R `analytics-apply-branch.json` records `decision: declined`, `GTM-NLHL3J49`, `G-PQEY3MD74C`, 0 API calls. The serializer also needs the GTM container ID (`serialize-gtm-import.js:118`), and the site reads `gtm_container_id` (`dev-build-astro/subroutines/analytics/gtm.md:147`).
- Challenge (A): merge `21a73e956` (2026-09-18, gtm-import-boundary, #18) fixed the import format (export dialect, builtInVariable, container descriptor from `import_requirements.public_id`, Merge instruction). It changed no route or blueprint. Blueprint `analytics-config` runs `route: plan` without `mode: apply` (`local-business-website.md:116-120`), so `write-deliverables.md:79-84` Step 4 is skipped. `analytics-apply-execute` runs `route: execute` = `[apply/execute-api-sequence]` (`SKILL.md:171-172`). D&R's 9-18 import came from direct-mode `targeted` runs.
- 39a: no phase move. The operator supplies the IDs in the integrations file before page-assembly-prep, page-assembly-prep installs from that file after layouts, the analytics phases stay in place, and the execute run writes the import file. Missing IDs halt page-assembly-prep naming file and keys.
- 40a: the operator always creates the GA4 property and GTM container by hand and supplies both IDs.
- Reason: the IDs exist before the build, so 29c's move (made because only execute created them) has no purpose. Same pattern as the landing page (`advertising-landing-page.md:915`).
- Supersedes from 29c: the phase move, the production-URL step, `api/resolve-target` in execute, the `outputs.json`-first ladder, removal of `local-business-website.md:1433,1164`, the emdash retarget, and C P7's risk. Kept: 27a entries in page-assembly-prep after layouts, apply-config restructure, event markup rule, bound offers not applicable, 30a.
- No external call in the leaf, so the held B/C proof disagreement ends.

## Final-shape check of 39a/40a (2026-10-05)

Sources: slots/analytics-final-request.md, analytics-final-B.md, analytics-final-C.md. Accepted (A):
- Execute (B F2-F4, C J1-J3): one new written step for the declined branch. It reads `decision` and IDs from `analytics-apply-branch.json`, goals, container type and Clarity from the plan's `analytics-config.yaml` (handoff `analytics_config_path`), rebuilds the desired state through `_shared/mapping/goal-to-gtm` (delivered to the route), writes `gtm-desired-state.json` and runs the serializer (write-deliverables Steps 3 and 4 only). No rerun of decision subroutines or credential election, no fetch-docs, no rewrite of plan files. `outputs.json` stays absent (B, C J5).
- Gate (B F5, C J4): `analytics-apply-output` on declined with container type `gtm` requires `gtm-container-import.json` and runs `verify-gtm-import.js`. Own-test through real regeneration and serializer: valid envelope, supplied IDs, no pending placeholder, missing-ID refusal, enabled-Clarity input.
- Prerequisite keys (C J6, J7, B F2): nested `gtm.container_public_id`, `ga4.measurement_id`, plus `analytics_apply.decision: declined`.
- page-assembly-prep halt names only the key the configured container type needs (C J10). A missing `ga4.measurement_id` on a GTM site is caught by the serializer at execute.
- Greenfield create is no longer reachable from the website blueprints (40a). Fix `local-business-website.md:1445` parent-account text (C J9).
- Known limit (C J8): with OAuth variables set, check-credentials elects apply on its own (`check-credentials.md:217-220`) and the run calls Google on the hand-made container. The leaf holds while those variables are absent. Not changed here.
- Held (A vs B F1): B asks to record the operator prerequisite in `readiness.yaml` inputs. A keeps `inputs: []`: the IDs are per consumer project at run time, not a need for implementing this leaf, and an input would block dispatch. The halt enforces it.
