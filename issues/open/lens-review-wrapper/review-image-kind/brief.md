# Brief: review-image-kind

## What

In `integrations/lens/review-csp-contract.ts` add a fifth request kind `image-element` to `REVIEW_REQUEST_KINDS` and `REVIEW_CSP_REQUIREMENTS`: `requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]`. Add its branch to `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` `$defs.reviewCspVerdict` (`governing_directives` one item from `[null, "img-src", "default-src"]`). No logic change in `reconcilePolicy`, `evaluate`, `evaluatePolicyOccurrences`, the review wrapper or deploy-core.

Observable outcome: on a site whose CSP restricts `img-src` (or has a restrictive `default-src` and no `img-src`), the review wrapper's reconciled policy allows images from the Lens API origin, the review deploy's CSP check requires it, and production CSP stays without any Lens origin.

## Why

Tamdoma/tamdoma-framework#939: the Lens toolbar shows alt text "Logo" in review mode because the site's `img-src` blocks `<Lens API origin>/public/partners/<id>/logo`. The contract widens `connect-src` for the API origin but has no image kind. The Lens widget builds the logo as an `<img>` on the API origin (Lens `workers/widget/src/widget-js.ts`, `workers/api/src/handlers/publicSessionExchange.ts`), and the URL answers 200 `image/svg+xml` (`issues/chart/lens-review-wrapper/forks/review-fixes.md` `## Charting proofs` 2).

## Done-criteria

1. `reconcilePolicy` on `img-src 'self'` returns `img-src 'self' <REVIEW_API_ORIGIN>`; on `default-src 'self'` with no `img-src` it appends `img-src 'self' <REVIEW_API_ORIGIN>`; on `img-src 'none'` it returns `img-src <REVIEW_API_ORIGIN>`. For each of these three, `evaluate(policy, 'image-element')` is not allowed before reconcile and allowed after. A policy with neither `img-src` nor `default-src` gets no `img-src` from reconcile and evaluates `image-element` as allowed with `governing_directives: [null]` before and after. On the base commit `image-element` is not a request kind (red first). Proof: own tests at the contract boundary, including the shared review CSP case table the wrapper and connector tests already iterate. (A,B,C)
2. A review deploy proof holding `image-element` verdicts governed by `img-src`, by `default-src` and by none validates against `deploy-log.schema.json`, and an `image-element` verdict with `governing_directives: ["connect-src"]` is rejected. Proof: own test of the deploy-log schema. (B,C)
3. A served review page whose enforced policy does not allow images from the Lens API origin is refused by the review widget probe with `REVIEW_CSP_REFUSED` naming `image-element`. Proof: own test at the `probeReviewWidget` boundary. (B)
