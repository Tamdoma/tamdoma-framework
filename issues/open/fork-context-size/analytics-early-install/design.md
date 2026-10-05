# Design: analytics-early-install

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Answer, part 1 (2026-10-04)

Operator: "24a | 25a | 26 - Analytics is usually added after the website goes live. Check that statement, because your answer mabe doesn't make sense? Challenge me, maybe I just don't understand it | 27a | 28 - look at my 26 question"

- 24a: test-verify route `substrate-coverage` = `[verify/substrate-coverage]`, content per left-merged "After rebuttals" X1. `r0-substrate-verify` names it. Fix `journey-strategy-audit.md:188,378` and `test-audit-journey-strategy/SKILL.md:262`.
- 25a: `fixture-evidence-review` names `route: invariant-adherence`, one injector test asserts it. Docs claim structural route resolution only.
- 27a: four entries in the analytics job, each provider file opens with a written guard on `container.type` that ends the step as not applicable and logs it. One sentence in `common-boilerplate.md:87`: an entry may end itself through its own written guard and must log that. Covers 9a `setup` and `prep/offer-reservation`.
- 26, 28: reopened by the operator. Checked against the blueprint (see Recheck).


Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Answer, part 3 (2026-10-04)

Operator, after asking whether the URL in GTM settings matters and how it fits the early code install, then "Consult with the consultant slots about this. I need the simplest, most elegant solution": "29c | 30a".

- 29c: as in the Q29 round above. Replaces 26b. Moving preflight and execute before page-assembly-prep, production URL as GA4 `defaultUri`, install with the real ID in page-assembly-prep after layouts, the listed cost, risk and surviving fixes.
- 30a: no preview-traffic handling. No host check in site code, no GTM trigger condition, no build switch, no GA4 filter step. Reports are read from launch day.
- Evidence (slots/host-merged.md, A,B,C): GTM sends no URL and GA4 `defaultUri` is an editable label, so an early production URL is safe. Preview visits are already counted today because execute precedes `site-client-review`. A site-side host rule can silently drop real visits (www vs apex) and stops the offer check when its `live_url` is workers.dev. GA4's hostname exclude filter (`contains workers.dev`) stays an optional manual step the operator can add on any later day.
- Reason: the exposure exists today, is small and dated before launch, and every guard adds a way to lose real data.


Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/leftover-owners.md`

### Answer, Q38-Q40 (2026-10-05)

Operator, Q38: "38 - this is a manual step, the operator will always create the GA account manually, and give the measurement ID. That measurement ID is used to create the JSON object for the GTM import which is done today I believe?"
Operator: "39a | 40a | challenge: look at the merge that happened on September 18th when we actually created the proper json export format."

- Q38 recheck (A): the declined branch works in code. D&R `analytics-apply-branch.json` records `decision: declined`, `GTM-NLHL3J49`, `G-PQEY3MD74C`, 0 API calls. The serializer also needs the GTM container ID (`serialize-gtm-import.js:118`), and the site reads `gtm_container_id` (`dev-build-astro/subroutines/analytics/gtm.md:147`).
- Challenge (A): merge `21a73e956` (2026-09-18, gtm-import-boundary, #18) fixed the import format (export dialect, builtInVariable, container descriptor from `import_requirements.public_id`, Merge instruction). It changed no route or blueprint. Blueprint `analytics-config` runs `route: plan` without `mode: apply` (`local-business-website.md:116-120`), so `write-deliverables.md:79-84` Step 4 is skipped. `analytics-apply-execute` runs `route: execute` = `[apply/execute-api-sequence]` (`SKILL.md:171-172`). D&R's 9-18 import came from direct-mode `targeted` runs.
- 39a: no phase move. The operator supplies the IDs in the integrations file before page-assembly-prep, page-assembly-prep installs from that file after layouts, the analytics phases stay in place, and the execute run writes the import file. Missing IDs halt page-assembly-prep naming file and keys.
- 40a: the operator always creates the GA4 property and GTM container by hand and supplies both IDs.
- Reason: the IDs exist before the build, so 29c's move (made because only execute created them) has no purpose. Same pattern as the landing page (`advertising-landing-page.md:915`).
- Supersedes from 29c: the phase move, the production-URL step, `api/resolve-target` in execute, the `outputs.json`-first ladder, removal of `local-business-website.md:1433,1164`, the emdash retarget, and C P7's risk. Kept: 27a entries in page-assembly-prep after layouts, apply-config restructure, event markup rule, bound offers not applicable, 30a.
- No external call in the leaf, so the held B/C proof disagreement ends.

### Final-shape check of 39a/40a (2026-10-05)

Sources: slots/analytics-final-request.md, analytics-final-B.md, analytics-final-C.md. Accepted (A):
- Execute (B F2-F4, C J1-J3): one new written step for the declined branch. It reads `decision` and IDs from `analytics-apply-branch.json`, goals, container type and Clarity from the plan's `analytics-config.yaml` (handoff `analytics_config_path`), rebuilds the desired state through `_shared/mapping/goal-to-gtm` (delivered to the route), writes `gtm-desired-state.json` and runs the serializer (write-deliverables Steps 3 and 4 only). No rerun of decision subroutines or credential election, no fetch-docs, no rewrite of plan files. `outputs.json` stays absent (B, C J5).
- Gate (B F5, C J4): `analytics-apply-output` on declined with container type `gtm` requires `gtm-container-import.json` and runs `verify-gtm-import.js`. Own-test through real regeneration and serializer: valid envelope, supplied IDs, no pending placeholder, missing-ID refusal, enabled-Clarity input.
- Prerequisite keys (C J6, J7, B F2): nested `gtm.container_public_id`, `ga4.measurement_id`, plus `analytics_apply.decision: declined`.
- page-assembly-prep halt names only the key the configured container type needs (C J10). A missing `ga4.measurement_id` on a GTM site is caught by the serializer at execute.
- Greenfield create is no longer reachable from the website blueprints (40a). Fix `local-business-website.md:1445` parent-account text (C J9).
- Known limit (C J8): with OAuth variables set, check-credentials elects apply on its own (`check-credentials.md:217-220`) and the run calls Google on the hand-made container. The leaf holds while those variables are absent. Not changed here.
- Held (A vs B F1): B asks to record the operator prerequisite in `readiness.yaml` inputs. A keeps `inputs: []`: the IDs are per consumer project at run time, not a need for implementing this leaf, and an input would block dispatch. The halt enforces it.

### Excluded here

- 24a: substrate-verify-route. 25a: extension-routes. 27a's boilerplate sentence: component-build-split (this leaf applies it to the provider entries).
- From 29c, superseded by 39a: the phase move, the production-URL step, `api/resolve-target` in execute, the `outputs.json`-first ladder, removal of `local-business-website.md:1433,1164`, the emdash retarget, and the early-Google-resources risk. 26b and Q28 were already replaced.
- The apply-elected API branch is not changed. Greenfield create is no longer reachable from the website blueprints (40a).

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- No Google, Cloudflare or deploy calls in this leaf, so no operation proof. The change is route and blueprint composition, one written step, one gate rule and site templates.
- Cheapest sufficient test: an injector test for the execute and page-assembly-prep routes, the gate on declined GTM fixtures with and without a valid import, the own-test through real regeneration and serializer (criterion 5), and a template build check on the existing analytics verifiers (`verify-consent-lifecycle.js`, `verify-analytics-id.js`) against a fixture site with a valid ID, a missing ID and a bound offer.
- The operator's IDs are a run-time prerequisite in each consumer project, enforced by the page-assembly-prep halt. They are not a need for implementing this leaf, so `readiness.yaml` lists no input (A). B asked to record them as an input (analytics-final-B.md F1). A holds: an input would block dispatch of a leaf that needs no outside value.
- Known limit (C J8): with OAuth variables set, check-credentials elects apply on its own (`check-credentials.md:217-220`) and would call Google on the hand-made container. The leaf holds while those variables are absent, as on D&R. Not changed here.

## Leaf architecture

Owned surfaces: `workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` (page-assembly-prep analytics inputs and `local-business-website.md:1445` text), `skills/arch-create-analytics-config/` execute route, the new declined-import step, the injection mapping for `_shared/mapping/goal-to-gtm`, `scripts/verify-analytics-apply.js` and its fixtures, `skills/dev-build-astro/` analytics subroutines (`analytics/apply-config`, `analytics/consent-lifecycle`, `analytics/gtm`, `analytics/ga4-direct`), its page-assembly-prep route, and the component-build event markup rule.

The declined-import step runs write-deliverables Steps 3 and 4 only (`write-deliverables.md:68-93`), split into its own entry or reached through a written guard on Steps 2, 5 and 6. The integrations keys are nested (`check-credentials.md:118-120`). The branch artifact uses flat names (`:272-274`).

Dependency: the page-assembly-prep route order is component-build-split's 9a order with the four analytics entries inserted right after layouts.

Exclusions: no host check, GTM trigger condition, build switch or GA4 filter (30a). No phase moves.

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Final-shape check: `slots/analytics-final-request.md`, `analytics-final-B.md`, `analytics-final-C.md`.
