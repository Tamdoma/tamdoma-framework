# Brief: extension-routes

## What
Extension contributions carry `target_phase` and `inputs` only, and inserted extension phases name `route:` instead of `subroutines:`. The extension validator rejects either key where it no longer belongs. The redirect-continuity phases get the routes in rows W2, W4, N1 and N6, adding the new skill routes those rows name. The fixture extension's review phase names `route: invariant-adherence`.

## Why
Contribution `subroutines` are validated but never reach the fork (`extension-registry.ts:307`), and inserted phases that list `subroutines:` get the skill's whole default route. Both make the extension say one thing while the worker gets another.

## Done-criteria
1. The extension validator rejects a contribution carrying `subroutines` and an inserted phase carrying `subroutines:`, naming the extension, phase and key.
2. Every shipped extension, the fixture manifest and its consumer copies validate under the new rules: contributions carry `inputs` only and every inserted phase names `route:`.
3. The redirect-continuity phases resolve to the routes in rows W2, W4, N1 and N6 (After rebuttals): dev-build-astro gains `build-verify` (phases/build-verify only, no verification-gates), test-audit-technical-seo gains `redirect-inventory` (prep/redirect-inventory alone), dev-build-redirects gains one route per phase for proposal, review-and-freeze and emission, and `redirect-continuity-verify` names the existing `redirect-continuity` route.
4. The fixture's `fixture-evidence-review` phase names `route: invariant-adherence`, and the injector delivers that route to it, not render coverage.
5. `fixture-extension-proof/extension.md:64-71`, `extension-composition.md`, `docs/extensions.md` and meta-create-extension no longer offer contribution `subroutines` and claim only structural route resolution for inserted phases.
6. A contribution carrying `subroutines` is still rejected after the obsolete contribution-merge expectations are removed. (B)
