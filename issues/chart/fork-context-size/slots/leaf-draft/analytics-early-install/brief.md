# Brief: analytics-early-install

## What
In the website blueprints, the analytics preflight and execute phases move before page-assembly-prep, and page-assembly-prep installs the analytics site code with the real public ID right after layouts. apply-config becomes four route entries with written provider guards. The execute route writes `outputs.json` with the public IDs, and the GA4 stream URL is the production URL.

Consumes from component-build-split: the `layouts` subroutine and the 9a page-assembly-prep route, the `common-boilerplate.md:87` guard sentence, and the component-build route that receives the event markup rule.

## Why
dev-build-astro's analytics route is used by no phase, apply-config calls subroutines its route does not deliver, and the real ID exists only after execute, nine phases after the site code is written. Moving the account step early puts the real ID in the build with one BaseLayout writer (9a), and existing render, SEO and post-build checks see it.

## Done-criteria
1. In local-business, `analytics-apply-preflight` and `analytics-apply-execute` run right after `deployment-intake`. In national-brand and ecommerce they run right after `analytics-config`. Gate `analytics-apply-output` and the contract rows move with them. advertising-landing-page order is unchanged.
2. national-brand and ecommerce record an operator-confirmed production URL before the moved phases. The execute handoff passes that URL as the GA4 stream URL in all three blueprints.
3. The `execute` route lists `api/resolve-target` and `output/write-deliverables`, and gate `analytics-apply-output` passes on the existing fixture `scripts/fixtures/analytics-apply/configured-pass/outputs.json`. The first real write is the next real project (C).
4. page-assembly-prep runs the four analytics entries right after layouts. The entries create `Analytics.astro`, consent code, the BaseLayout `<head>` mount and `src/data/analytics.public.json` with the ID read by the ladder: `outputs.json`, then the branch artifact or integrations ID, then the committed sink.
5. Each provider entry opens with a written guard on `container.type` that ends the step as not applicable and logs it. apply-config has no nested invocation and verifies installation after consent and the applicable provider. Declined analytics with no ID and bound offer runs end as not applicable. An elected install without a valid ID halts.
6. component-build carries one event markup rule (`data-track-cta`, `data-cta-location`) read from `analytics_config_path`.
7. The `local-business-website.md:1433` "live" criterion and `:1164` prerequisite are gone. emdash-cms attaches after `deployment-bringup` in national-brand and ecommerce, and after `site-client-review` in local-business. No preview-traffic handling is added.
