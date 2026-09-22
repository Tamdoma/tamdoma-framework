# Intake: review-lane-provenance

## Scope
The `review_or_comparison` site type invents third-party businesses, reviewer names and ratings and emits them as `Review` structured data. One issue; leaf count depends on the fork.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#35

## Source: Tamdoma/tamdoma-framework#35
# review_or_comparison lane generates reviews, reviewer identities and ratings for businesses that do not exist

Source: Tamdoma/tamdoma-framework#35
URL: https://github.com/Tamdoma/tamdoma-framework/issues/35

Unverified intake.

## Observation

In a ten-site `satellite-network` run, the `review_or_comparison` site type produced sites made of reviews of businesses that do not exist. The chain that produced this:

1. **Page planning requires a provider pool with no provenance requirement.** The planner turns each per-city provider pool entry into a `provider_review` page and into entries on `topn_list` pages. The pool format is a bare list of name strings with no verification field. For a niche with no shipped pool, the pool had to be authored during the run, and nothing required its entries to be real, verified businesses. The pool used held invented names (neighborhood plus a generic noun).

2. **The schema step emitted review markup for every one of them.** For each `provider_review` page, page-schema discovery produced a `Review` entity with a `reviewRating` slot and a `Person` author carrying an invented name. This applied to the review of the real client too.

3. **The content writer then wrote review prose for each invented business.** A full content weave of one site completed with all contract gates passing, producing review prose for four invented businesses.

4. **Nothing flagged it.** No phase, hook or audit up to and including content weave raised anything. It was caught only by operator review of pilot pages.

Concretely: two sites of type `review_or_comparison` received sitemaps with nine review pages of invented businesses and two review pages of the real client, and their page schemas contained a `Review` entity, an invented reviewer name and a rating slot on every review page.

"Never invents business identity" is stated as a contract of the writing and schema skills. It is enforced for the site's own identity and for the client, but not for third-party providers, reviewers or ratings.

## Location

Tamdoma framework, `satellite-network` blueprint, `review_or_comparison` site type. Surfaces involved:

- Provider pool data contract (format and verification requirement)
- Page planner behavior for the `topn_list` and `provider_review` page kinds
- Page-schema templates for review kinds (`Review`, reviewer `Person`, `reviewRating`)
- Content-writer page kinds `provider_review`, `topn_list`, and the verdict portions of `comparison`
- Preflight and audit coverage for identity provenance of third parties

## Reproduction

1. Configure a `satellite-network` network with one or more sites of type `review_or_comparison`, in a niche with no shipped provider pool.
2. Author a provider pool to satisfy the planner (any list of name strings is accepted).
3. Run the blueprint through page planning, page-schema discovery and content weave.
4. Observe the generated sitemap, `schema.json` and page bodies: review pages, `Review` entities with `reviewRating`, `Person` authors with invented names, and review prose, for businesses that were never verified to exist.

Frequency: deterministic. Per the shared contracts involved, any network in any niche using `review_or_comparison` reproduces it.

## Expected behavior

The framework never emits review markup, reviewer identities or ratings that are not backed by operator-supplied evidence, and never writes reviews of named third-party businesses unless each business is operator-verified. A site type that cannot meet that bar in a given niche halts before planning pages, with a clear halt code.

Every proper noun that names a business or person, and every rating, traces to operator-supplied or verified evidence.

## Urgency

High. This is publishable output that names third-party businesses that do not exist, carrying structured `Review` markup with fabricated reviewer identities and ratings, including on a page reviewing the operator's real client. The exposure is legal and search-policy, not workflow, and it reached full content generation with every contract gate passing.

Known workaround, applied by the reporting operator: re-plan the affected sites to a site type that does not route third-party review pages (`info_or_blog`), and leave the locally authored pool files unused. This required re-running page planning, page-schema discovery, link planning, image-slot planning and an audit for both sites. There is no workaround that keeps the `review_or_comparison` lane usable in a niche without verified provider data.

## Agent findings
(A, verified 2026-09-22) `generate-sitemap.ts:82-84` types the provider pool as `providers: string[]`; :244 reads `data/provider-pools/<geography>.json`; :267,281,297 turn each drawn name into a `provider_review` page. The framework ships one pool, `provider-pools/phoenix-az.json`, whose entries are pattern-generated names ("Copper Air", "Copper Comfort", "Cactus Cooling"), so the shipped data itself is invented providers. `arch-discover-page-schema/templates/review-provider.json` emits `Review` with `itemReviewed.LocalBusiness.name = provider.name`, `reviewRating` from `content-weaver:review_rating_value` and a `Person` author whose name is drawn from `name-pools/reviewers/default.json` ("Avery B.", "Bailey C.", ...) when the operator supplies none (`process.md:25,67`). `write-satellite-content/subroutines/targeted/page-kind-provider_review.md` instructs "verdict: careful, evidence-light summary" and "pros-cons ... without fake firsthand claims", so the prose is a review of a business nobody used. `page-mix-tables.json:46-48` makes `provider_review` the filler kind for the site type, so a review site is mostly provider reviews by construction. "Never invents business identity" (`SKILL.md:7`, `arch-discover-page-schema/SKILL.md:4`) is enforced only for `partner_business` NAP.
(A 2026-09-22, better-than-training, outside source) Google Search Central, review snippet structured data guidelines (https://developers.google.com/search/docs/appearance/structured-data/review-snippet, read 2026-09-22): "Ratings must be sourced directly from users"; "Don't include fake or undisclosed incentivized reviews on your page or in your structured data markup"; "The reviewer's name must be a valid name." A satellite network has no users who reviewed the providers, so the lane cannot satisfy the policy for `Review`/`reviewRating` markup regardless of provider provenance.
