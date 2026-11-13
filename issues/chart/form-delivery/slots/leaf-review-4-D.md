# Leaf review 4, website-form-closure, slot D (read as the implementer)

Evidence codes G1 to G6 refer to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/website-proof-final-check-4-D.md. Checked at HEAD 90c634004c. Drafts not edited.

Resolved from my first review: L1 to L6, L9 to L12, L14 to L16 (gate and route merge dropped), L7 (no `_headers` decided), L19 (K8).

## Criteria I cannot fulfil within the owned surfaces

- M1. Criteria 4 and 5. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` is not an owned surface. Its fixture builder sets `projectConfigPath` under `.spec/workspaces/website/infrastructure/deploy.yaml`, and the file holds 155 calls to `runBringUp`, `runReviewDeploy` or `runGoLive` (G2). I cannot add the call without changing that file.
- M2. Criterion 6. The compile step needs input paths I cannot find. `phases/setup.md` "Pre-build CSP policy" gives a location only for `forms.yaml` (G5).
- M3. Criterion 6. The condition "whose dist has a form" skips the #587 case, where the edit adds the first form (G4). As written the criterion can be met by a step that never runs for the bug in the Why section.
- M4. Criterion 4, taken with "with a passing dist they proceed as today". On a new site with a Botpoison form no build route produces a passing dist (G3), and the producers are excluded from this leaf. The criterion holds on fixtures and halts every real first deploy.

## Criteria that name a test file, assertion or count

none.

## Binding decisions the design lacks or contradicts

- M5. Placement. "After the join and EmDash branches return" does not exist in `runReviewDeploy`, and `runGoLive` has no early EmDash return (G1). Bind per function: in `runReviewDeploy` before `resolveTransportRemote` and before the `deploy.yaml` and wrangler-config writes, and in `runBringUp` and `runGoLive` before `assertWranglerVersion`, since criterion 4 says "before any ... wrangler call".
- M6. Injection. The Standing design says the attachment is proven "through `deploy-core.ts`'s existing dependency injection". The three dependency types (`BringUpDependencies`, `ReviewDeployDependencies`, `GoLiveDependencies`) have no check member today. Bind that the check is a new member with the real check as default.
- M7. "Producers unchanged" rests on K6, which reads two sites deployed in October under a prep step that no longer writes `_headers`. It contradicts the code path for a first build today (G3).
- M8. Missing: who declares a form that `apply-change` adds. `forms.yaml` has one writer, `finalize/forms-declaration`, fed by the assembly log (G6).
- M9. Missing: a bound on the run. It visits every built page on three routes and on every fix-loop round. No page limit, timeout or halt reason for a timeout is stated.
- M10. Missing: the browser launch path. `deploy-core.ts` already launches Chromium through `_shared/libraries/browser-owner/index.mjs` `launchTestBrowser`. The design names only the `playwright` dependency.
- M11. Missing: whether a missing or empty dist halts with `FORM_DELIVERY_FAILED` (criterion 4) or its own code. One code for "no build" and "form broken" makes the remedy unclear in the halt details.

## "Open for the plan" items that hide a charter decision

- M12. "Which fixtures change". This is M1 and M6. Every static fixture changes unless the check is injected.
- "How the check's local server attaches each route's header" is fine for the plan.

## Consumers of changed state the architecture misses

- M13. `test/deploy-core.test.ts` (M1). It also contains every listed halt code (`grep -l GO_LIVE_CSP_IDENTITY_MISSING` returns it), so it may assert that the code lists agree. Not read in full by me.
- M14. `dev-cf-workers-deploy/SKILL.md` names halt codes (`HEADERS_STALE` appears there). It is not in the enumeration list of the owned surfaces.
- M15. `dev-cf-workers-setup/scripts/setup-core.ts` emits smoke bring-up handoffs that run `run-bring-up.ts` on an operator-supplied `project_config_path`. A smoke project in the `website` workspace enters the check. To check, not proven a defect.
- M16. `dev-build-emdash/scripts/launch-core.ts` and `end-offer.ts` call the three functions. They are EmDash and join paths, so they should be skipped. Name them so the skip is verified.

## Pre-existing key parts with no proof

- M17. Signpost 6a. No run of the check or a prototype against a real consumer dist (K6 limits). Stopsol has a local `website/dist` and `@playwright/test` installed, so the run is possible. It fails on any `securitypolicyviolation` on any page, so one unrelated violation halts that site's next deploy.
- M18. The readiness proof for deploy route order says "read, not executed". G1 shows the read missed that `runReviewDeploy` has no branches to wait for.
