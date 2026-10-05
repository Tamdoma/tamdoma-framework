# Brief: analytics-early-install

## What
The website builds install the analytics site code in page-assembly-prep, right after layouts, using the IDs the operator put in the integrations file. apply-config becomes four route entries with written provider guards. The declined execute run writes a valid `gtm-container-import.json` from the operator's IDs through one narrow step, and the output gate checks that file. No analytics phase moves.

Consumes from component-build-split: the `layouts` subroutine and the 9a page-assembly-prep route, the `common-boilerplate.md:87` guard sentence, and the component-build route that receives the event markup rule.

## Why
The operator always creates the GA4 property and GTM container by hand and supplies both IDs (40a). Today dev-build-astro's analytics route is used by no phase, apply-config calls subroutines its route does not deliver, and no blueprint phase delivers the declined import step: `analytics-config` runs in plan mode, so write-deliverables Step 4 is skipped, and the `execute` route lists only `apply/execute-api-sequence`. D&R's import file came from direct-mode runs. The analytics-apply-output gate passes on declined without looking for the file.

## Done-criteria
1. page-assembly-prep runs the four analytics entries right after layouts. They create `Analytics.astro`, consent code, the BaseLayout `<head>` mount and `src/data/analytics.public.json` from the integrations file `/.spec/shared/business/integrations/google-analytics.yaml` (nested keys `gtm.container_public_id`, `ga4.measurement_id`). A missing key for the configured container type halts and names the file and key. Bound offer runs end as not applicable.
2. Each provider entry opens with a written guard on `container.type` that ends the step as not applicable and logs it. apply-config has no nested invocation and verifies installation after consent and the applicable provider.
3. The `execute` route delivers one new declined-import step and `_shared/mapping/goal-to-gtm`. The step reads `decision` and the IDs from `analytics-apply-branch.json` and goals, container type and Clarity from the plan's `analytics-config.yaml`. It rebuilds `gtm-desired-state.json` through goal-to-gtm and runs the serializer. It does not rerun decision subroutines or credential election, call fetch-docs, rewrite other plan files, or write `outputs.json`.
4. On `decision: declined` with container type `gtm`, gate `analytics-apply-output` requires `gtm-container-import.json` and runs `verify-gtm-import.js` on it. It passes on a declined GTM fixture with a valid import file and fails without one.
5. An own-test runs real regeneration plus the serializer: valid export envelope, the supplied IDs, no pending measurement placeholder, refusal on a missing ID, and enabled-Clarity input coverage.
6. component-build carries one event markup rule (`data-track-cta`, `data-cta-location`) read from `analytics_config_path`.
7. Analytics phase order is unchanged in all blueprints. `local-business-website.md:1445` names the operator's IDs and `analytics_apply.decision: declined` instead of parent account IDs. No preview-traffic handling is added.
