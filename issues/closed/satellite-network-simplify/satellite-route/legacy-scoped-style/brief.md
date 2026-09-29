# Brief: legacy-scoped-style

## What
The legacy satellite build (`per-site-build`, `scope: satellite-network`, satellite-network.md:53-58) sets `scopedStyleStrategy: 'class'` in each site's `astro.config.mjs`. Scoped styles then key on a class that `hash-css-classes` already rewrites in both CSS and HTML. The anonymizer's residual check also looks for `data-astro`, so a build without the setting fails instead of reporting `ok`.

A checked-in scoped-style fixture proves both paths with a real `astro build`. (B) It asserts one computed style before and after anonymization, runs the real audit on the anonymized bytes, and runs the deploy preflight on the same bytes. The runbook gives old networks a clean rebuild and re-audit. #53 stays open for any old output not rebuilt that way.

## Why
#53: Astro's default scoped styles bind CSS to `data-astro-cid-*` attributes. `strip-generator-fingerprints` removes the attributes from HTML and leaves the CSS selectors, so scoped rules stop matching. The anonymizer's verifier checks only `_astro/` (dev-anonymize-dom/scripts/verify-post-anonymization.ts:77-83, 249) and reports success on unstyled output. Only the audit's generator-marker string check trips later (test-audit-satellite-network/scripts/audit-core.ts:737-740), and it checks HTML only. The operator's workaround was `scopedStyleStrategy: 'class'` in all ten configs plus a rebuild (seed 53:75). Old-contract networks still run this path (Q12).

## Done-criteria
1. dev-build-astro's build procedure (subroutines/phases/whole-skill-default.md) states that a `scope: satellite-network` build writes `scopedStyleStrategy: 'class'` into `astro.config.mjs`. Builds for other scopes and the shared config template are unchanged.
2. `verify-post-anonymization.ts` reports `astro_references_absent: false` when any HTML, CSS, JS or SVG file in dist contains `data-astro`, and the pipeline halts on it as it does for `_astro/`.
3. A checked-in fixture Astro project has one page and one component with a scoped `<style>` rule on a distinctive property. A test builds it with the real `astro` dev dependency using the satellite config and runs `run-pipeline.ts` on the output. It runs as `bun run test:legacy-scoped-style`, which `framework:verify:core` calls.
4. With the class strategy:
   - no `data-astro` remains in any dist file
   - every class in a CSS selector appears on an element in the same document
   - (B) in one browser-core run, the scoped element's computed value of the distinctive property equals the rule's value in both the pre-anonymization and the anonymized dist
   - the pipeline summary is `ok`
5. With the class strategy, the real per-site audit passes on the anonymized dist, including the generator-marker check. Deploy preflight `assertBuildFresh` (dev-cf-pages-deploy subroutines/validation/preflight/index.ts:41-55) accepts the same dist with the anonymizer's recorded hash. One changed byte in dist after the audit halts preflight with `STALE_BUILD_DETECTED`.
6. Negative: the same fixture built with Astro's default strategy halts in the anonymizer on the residual check (criterion 2) and names `data-astro`. It never reaches an `ok` summary.
7. The existing dev-anonymize-dom tests pass unchanged.
8. The satellite-network runbook tells an operator resuming an old-contract network to clean `07-build/`, rerun `per-site-build`, `per-site-dom-anonymize` and `per-site-audit` on this release, and deploy only after preflight passes. It states that #53 stays open for any old output not rebuilt and re-audited this way.
9. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
None.
