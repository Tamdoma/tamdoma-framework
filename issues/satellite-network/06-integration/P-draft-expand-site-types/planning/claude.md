# Position

The change is correct, the home is correct, and the constraint is the right one. The closed-set rule in Leaf 4 was deliberately written so that any site-type expansion would have to go through one coordinated cross-leaf change rather than getting smuggled into individual leaves. This issue is the legitimate path: 06-integration is where cross-leaf coordination work lives, and the regression budget belongs to a single coordinated PR rather than a sequence of leaf-by-leaf edits that would necessarily produce a window where the cross-leaf enum-identity invariant is broken.

The non-negotiable framing for this leaf is the regression boundary. The user wrote "without regression"; that has a precise operational meaning here. Leaf 2's persona seed is `sha256(niche|geo|site_type|seed|archetype_blacklist)`. Adding `local_directory` to the enum does not change the hash for the existing three values *unless* implementation also reorders inputs, changes string casing, normalizes whitespace differently, or restructures the archetype-blacklist serialization. Any of those changes regresses every existing fixture. The implementation must touch only the *additions* and leave every existing computation byte-identical. The regression harness is therefore not optional ceremony — it is the load-bearing acceptance gate.

Three positions I hold strongly:

1. **Ship `local_directory` only in this issue.** `news_or_magazine` is a separate decision because it forks the subtype-vs-top-level question (`NewsMediaOrganization` ⊂ `Organization`, `NewsArticle` ⊂ `Article`), and that fork has its own complexity surface. Ship one new site type, prove the regression contract, then take the news/magazine fork as a follow-up where it gets the attention it deserves. Cramming both into this leaf turns one coordinated PR into two coordinated debates landing in one merge.

2. **One coordinated PR, not a sequence.** A flag-gated sequential rollout (ship the enum extension in Leaf 2 first, then Leaf 4, then Leaf 3, etc.) creates a window where one leaf's `site_type` enum knows `local_directory` and another leaf's does not. The cross-leaf enum-identity invariant — which the closed-set rule exists to protect — is broken during that window, and any fixture that runs mid-window catches drift. The PR is heavy, but the heaviness is bounded by the deliverables list, and it is the correct shape for this kind of cross-leaf change.

3. **`local_directory` is a sibling site type, not a `review_or_comparison` subtype.** The temptation will be to reuse `review_or_comparison`'s machinery and call directory pages "reviewless review pages." That voice mismatch shows up immediately in content-weaver: an aggregator critic-voice ("we tested 12 plumbers and Acme came out on top") cannot render directory listing-curator content ("here are all 50 plumbers in Phoenix, sorted by category"). Schema-wise, the difference is `Review`+`AggregateRating` (review_or_comparison) vs `ItemList`-of-`LocalBusiness`-summaries (local_directory). Persona-wise, the difference is editorial critic vs listing curator. Force-fitting directory into review_or_comparison saves 5 mapping cells but breaks every downstream voice and schema invariant. Real sibling site type, real archetype family, real page-kind enum.

# Recommended Direction

1. **Site-type set for this issue: `local_directory` only.** Defer `news_or_magazine` to a follow-up. Document the deferral in `## Decision Framing` and the addendum log.

2. **Page-kind enum: 5 cells.** `home`, `category_listing`, `business_detail`, `geo_browse`, `about`. The `about` cell mirrors the existing `about` shape across the other three site types but ships its own template (`directory-about.json`) for ownership clarity even though the rendered payload is near-identical to `info-about.json`.

3. **IA shape: hub-and-spoke.**
   - `home` is root.
   - `category_listing` is a hub (e.g., `/plumbers/`, `/electricians/`).
   - `business_detail` is a child of `category_listing` (e.g., `/plumbers/acme-plumbing/`).
   - `geo_browse` is a sibling hub (e.g., `/phoenix/`, `/scottsdale/`).
   - `about` is direct child of `home`.

4. **Page-mix band.** `1 home + 8-20 business_detail + 3-6 category_listing + 1-3 geo_browse + 1 about` → range [14, 30]; floor enforcement via mandatory minimum draw of 8 `business_detail` to make the directory plausible. A directory with only 3 listings reads as a stub site and trips Google's quality signals.

5. **Persona archetype family: listing-curator.** 3-5 archetypes distinct from publisher voice (`info_or_blog`) and critic voice (`review_or_comparison`). Examples: `local-encyclopedia`, `concierge-guide`, `community-bulletin`, `niche-aggregator`. Final list to be decided in synthesis after Codex weighs in.

6. **Schema templates.** 5 new skeletons under `arch-discover-page-schema/templates/`:
   - `directory-home.json` — `Organization` (publisher) + `WebPage` + `ItemList` (preview of top categories or featured businesses).
   - `directory-category-listing.json` — `Organization` (publisher) + `CollectionPage` + `ItemList` of `LocalBusiness` summaries.
   - `directory-business-detail.json` — `Organization` (publisher) + `LocalBusiness` (full) + optional `AggregateRating` + optional `Review[]`. The `LocalBusiness` is the page's primary entity (allowed exception); the `Organization` is the publisher above it.
   - `directory-geo-browse.json` — `Organization` (publisher) + `CollectionPage` + `ItemList` of `LocalBusiness` summaries filtered by geo.
   - `directory-about.json` — `Organization` (publisher) + `AboutPage`.

7. **Type-purity exceptions.** The audit allowlist gains a third exception family for `LocalBusiness`: as `ItemList.itemListElement` items on `local_directory.category_listing`/`geo_browse`, and as the page entity on `local_directory.business_detail`. Negative fixtures cover the rejection path: `LocalBusiness` at top level on `local_directory.category_listing` is rejected; `LocalBusiness` outside `ItemList.itemListElement` and outside `business_detail` page-entity slot is rejected.

8. **Business-name pool ownership: Leaf 4.** Analogous to the provider-name pool for `provider_review`. Leaf 4 ships `name-pools/businesses/<niche>/<region_or_default>.json` and emits `business_name` on each `business_detail` sitemap entry. Leaf 3 consumes from sitemap, does not fabricate. Cross-leaf coordination ask is identical to the existing provider-name contract.

9. **Regression-test strategy: snapshot + assertion.** Snapshot fixtures: 10 personas × 3 existing site types × 1 niche+geo = 30 fixtures, byte-identical before and after. Assertion fixtures: cross-leaf enum-identity (every leaf's `site_type` enum strings match the orchestrator's catalog character-for-character) plus determinism-contract assertion (Leaf 2's hash convention unchanged for existing values).

10. **Rollout: one coordinated PR.** Touches Leaves 2, 3, 4, 9, orchestrator, content-weaver in a single merge. CI runs the regression harness (30 byte-identical fixtures) plus the new acceptance harness (10 `local_directory` fixtures) plus the cross-leaf enum-identity assertion. PR is approved when all three are green.

# Risks

1. **Determinism-hash regression on existing site types.** If implementation reorders the inputs to `sha256(niche|geo|site_type|seed|archetype_blacklist)` or changes string casing/normalization, every existing fixture regresses byte-by-byte. Smallest fix: regression harness is the load-bearing gate; CI rejects the PR if even one of the 30 fixtures changes. Implementation must touch only additions, never reorderings.

2. **Cross-leaf enum drift mid-rollout.** A flag-gated sequence creates a window where Leaf 2 knows `local_directory` and Leaf 9 does not. Any fixture or audit run during the window catches drift. Smallest fix: one coordinated PR, no flag gate.

3. **`LocalBusiness`-allowlist creep makes the audit fragile.** The allowlist grows from 2 exception families to 3 (potentially more if `news_or_magazine` later adds its own). Each new exception is a place where the audit might fail-open on a real type-purity violation. Smallest fix: encode the allowlist as a structured table in `pbn-quality-audit`'s schema-validity check 09 — `(site_type, page_kind, allowed_LocalBusiness_position)` rows — rather than as if-else branches. Easier to reason about and easier to extend without regression.

4. **Persona-archetype taxonomy expansion may force re-blacklist conventions.** Existing networks built with `archetype_blacklist=[..]` against the old taxonomy may produce different personas after the new listing-curator family is added if the taxonomy ordering changes. Smallest fix: append-only taxonomy — the new family is added at the end of the archetype list, never inserted mid-list, so existing blacklist indices remain stable.

5. **`ItemList`-of-`LocalBusiness` summaries trip Google's quality signals if too thin.** A directory listing that just emits 50 LocalBusiness names and URLs without addresses, phones, or descriptions reads as scraped data. Smallest fix: each `ItemList.itemListElement[].LocalBusiness` summary must include at minimum `name`, `address.addressLocality`, and one of `telephone` or `url`. Mandate this in the template skeleton; document it in `process.md`.

6. **Voice mismatch in content-weaver.** Listing-curator prose is structurally different from critic prose and publisher prose. If `content-weaver`'s per-site-type conventions are not extended carefully, `local_directory` pages will read like miniature `review_or_comparison` pages and the voice footprint regresses. Smallest fix: explicit per-page-kind prose conventions for `local_directory` in `content-weaver`, with at least 2 fixtures per page kind covering tone divergence.

7. **`news_or_magazine` deferral creates a known follow-up.** The deferral is correct but means revisiting this question separately. Smallest fix: document the deferral in `## Decision Framing` and add a `Future-state` note pointing at the follow-up issue when it exists.

8. **Business-name pool ownership at Leaf 4 may collide with existing provider-name pool.** Leaf 4 already owns the provider-name pool for `provider_review`. Adding a business-name pool for `business_detail` introduces a second pool with overlapping semantics. Smallest fix: keep the pools physically separate (`name-pools/providers/`, `name-pools/businesses/`) but document the shared "fictional local-business name" governance pattern under `name-pools/README.md`.

# Simpler Alternative

Skip `local_directory` entirely. Recommend operators use `review_or_comparison` for directory-shaped sites by writing review-light "we reviewed all 12 plumbers" content.

Pros: zero rewrites. Existing three site types remain untouched. No coordinated PR.

Cons: voice mismatch is real. `review_or_comparison`'s editorial critic voice cannot render directory listing-curator content without the schema also looking like aggregated reviews. The schema mismatch (`Review` + `AggregateRating` vs `ItemList`-of-`LocalBusiness`) is what Google reads to classify the site; a directory rendered as an aggregator may not pass Google's quality signals long-term, especially for queries where Google expects directory results (e.g., "plumbers in Phoenix"). Operators get a footprint diversifier on paper that does not actually diversify the search-engine-visible signals.

I do not recommend the simpler alternative. The whole point of adding a new site type is to actually diversify what Google sees; faking it inside `review_or_comparison` defeats the purpose. The coordinated cross-leaf PR is the correct cost for this benefit.

# Checklist

- [ ] Confirm Leaf 3's `P-synth-` synthesis is approved (or at `I-draft-` or later).
- [ ] Confirm the closed-set rule in Leaf 4 explicitly states "site types require a new leaf" — this leaf is that leaf.
- [ ] Lock the new-site-type set: `local_directory` only.
- [ ] Lock the `local_directory` page-kind enum: `home`, `category_listing`, `business_detail`, `geo_browse`, `about`.
- [ ] Lock the `local_directory` IA shape: hub-and-spoke (home → category_listing → business_detail; geo_browse sibling hub; about direct child of home).
- [ ] Lock the `local_directory` page-mix band: 1 home + 8-20 business_detail + 3-6 category_listing + 1-3 geo_browse + 1 about.
- [ ] Lock the persona archetype family: listing-curator (3-5 archetypes).
- [ ] Lock the schema templates: 5 new skeletons under `templates/`.
- [ ] Lock the type-purity exceptions: `LocalBusiness` allowed as `ItemList.itemListElement` on `category_listing`/`geo_browse` and as page entity on `business_detail`.
- [ ] Lock the business-name pool ownership: Leaf 4.
- [ ] Lock the regression-test strategy: snapshot fixtures (30) + cross-leaf enum-identity assertion + determinism-contract assertion.
- [ ] Lock the rollout strategy: one coordinated PR.
- [ ] Mandate `name`, `address.addressLocality`, and one of `telephone`/`url` as required fields in `ItemList.itemListElement[].LocalBusiness` summaries.
- [ ] Encode the audit allowlist as a structured `(site_type, page_kind, allowed_LocalBusiness_position)` table in `pbn-quality-audit`.
- [ ] Append-only persona archetype taxonomy: new listing-curator family appended at the end, never inserted mid-list.
- [ ] Document the `news_or_magazine` deferral and add a `Future-state` follow-up note.
- [ ] Author per-page-kind prose conventions for `local_directory` in `content-weaver`, with ≥2 fixtures per page kind covering tone divergence.

## Rebuttal Addendum

Pending — Codex has not written its independent position yet. This addendum will respond to Codex's planning position only, not to its rebuttal of mine.

## Addendum Log

- 2026-05-05: Initial independent planning position written from `planning/plan.md` and live repo context only; `planning/codex.md` was not read.
