# Brief: lighthouse-family-sample

## What

In `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` `selectPages`, read `<project>/.page-map.json` and resolve each route's page file with `routeFileFor` (`scripts/lib/architecture/composition-page-map-resolver.js`). Sample home, then the first route by path of every page file that renders two or more built routes, then single-route pages by path until five pages. A valid row whose `sources` name no page file or more than one joins the single-route pool. Home counts once, 404 stays excluded. The ok line states pages sampled, total routes and page files covered. A missing or invalid `.page-map.json` fails with one line naming the `page-map` gate; there is no first-five fallback. In `verification-gates.json` the lighthouse-floor entry lists `${project_path}/.page-map.json` under `artifacts`, its `timeout_ms` becomes 600000 with the Bash-maximum source named in its description, and the description and `subroutines/phases/post-build-gate.md` state the rule.

Observable outcome: every multi-route page file has one route scored by Lighthouse.

## Why

#759: the sample is home plus the first four paths by name, so product, category and blog templates sorted after light pages never get scored. On Buffalo the rule samples 11 pages; at up to three runs each that is about 343 s, over today's 300000 ms.

## Done-criteria

1. #759 Expected behavior: on a page map whose product, category, brand and blog page files each render several routes sorted after single pages, the sample holds one route of each multi-route page file (DF4 wording) plus home, and a below-floor product representative fails `evaluatePage` (D). Proof: own test with committed LHR fixtures, as `test:lighthouse-floor` does.
2. A page map whose rows include an empty `sources`, a layout-only `sources` and a row naming two page files samples each of those routes only from the single-route pool, and no built route outside 404 is dropped from the candidate set. Proof: own test.
3. A project with no `.page-map.json`, one that fails to parse, or a parseable map of the wrong shape (rows failing main's page-map validation) fails lighthouse-floor with one line naming the `page-map` gate; a valid row with ambiguous sources still samples from the single-route pool (B). Proof: own test.
4. The shipped lighthouse-floor entry lists `${project_path}/.page-map.json` under `artifacts`, so a map-only change blocks its receipt by the runner's existing bound-artifact rule (B, D). Proof: own registry check in `test/lighthouse-floor.test.ts`; the runner rule is `.claude/hooks/tests/gate-input-scope.test.ts` criterion 2, unchanged.
5. The existing real-Lighthouse cases still pass with a valid page map in their fixture projects (B). Proof: `test:lighthouse-floor`.
