# Planning — Expand Site Types

## User Intent Snapshot

- **Requested change**: Extend the satellite-network site-type catalog beyond the current closed set (`fake_business`, `review_or_comparison`, `info_or_blog`) by adding one or more new local site types — most likely `local_directory` (Yelp-clone listing-curator) and optionally `news_or_magazine` (`NewsMediaOrganization`/`NewsArticle` voice) — with zero regression on the existing three.
- **Outcome sought**: Networks can be deployed using the new site type(s); the existing three site types continue to ship byte-identical artifacts on identical inputs; every existing leaf's acceptance criteria remain green; the closed-set rule survives, just with a larger closed set.
- **Why this matters now**: Leaf 4's planning brief explicitly states "site types are a closed set; new site types require a new leaf." This issue is that leaf. The expansion was blocked from being absorbed into individual leaves by the closed-set rule, by design; the right home is one coordinated cross-leaf change. Operator request: directory-style satellite sites for footprint diversification, recommended by 2026 local-SEO guidance.
- **Constraints and exclusions**: No regression on existing three site types — same `(niche, geo, site_type, seed, archetype_blacklist)` continues to produce byte-identical output for `fake_business | review_or_comparison | info_or_blog`. No runtime site-type DSL. No site types beyond `local_directory` and (optionally) `news_or_magazine` in this issue. The work span is Leaves 2, 3, 4, 9, the orchestrator, and content-weaver in one coordinated change. No refactoring unrelated to the site-type extension.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: extend existing enums rather than introduce parallel enums; reuse existing page kinds where semantically equivalent (e.g., `about` is shared); prefer one coordinated PR over flag-gated sequential rollout to avoid mid-rollout cross-leaf enum drift.
- **Decision trigger**: Approve this planning brief so implementation-phase consultants can converge on (a) which new site types to ship in this leaf, (b) whether `news_or_magazine` is a top-level `site_type` or an `info_or_blog` voice subtype, (c) the new page-kind enum entries and IA shape, (d) the regression-test strategy for the existing three site types, (e) the rollout order across the affected leaves.

## Scope

**In scope**

- Add `local_directory` site type with: persona archetype family (listing-curator voice), 5 page kinds (`home`, `category_listing`, `business_detail`, `geo_browse`, `about`), schema templates (`Organization`-as-publisher + `ItemList` of `LocalBusiness` items; `LocalBusiness` allowed only inside `ItemList.itemListElement` and as the page entity on `business_detail`), audit allowlist updates.
- Decision-framing on whether to also add `news_or_magazine` (top-level site_type vs `info_or_blog` voice subtype). Defer if the answer is non-obvious; recommend `local_directory` only as the initial scope.
- Coordinated changes to: Leaf 2 (`arch-define-entity` / persona generator), Leaf 3 (`arch-discover-page-schema`), Leaf 4 (`arch-randomize-pbn-anatomy`), Leaf 9 (`pbn-quality-audit`), the orchestrator's site-type catalog, and `content-weaver`'s per-site-type prose conventions.
- Regression harness covering the three existing site types: same `(niche, geo, site_type, seed, archetype_blacklist)` inputs produce byte-identical artifacts before and after.
- Acceptance harness for the new site type(s) covering every page kind in each.
- Cross-leaf enum-identity assertion fixture verifying every leaf's `site_type` enum is character-identical to the orchestrator's catalog.

**Out of scope**

- Site types beyond `local_directory` and (optionally) `news_or_magazine`. Q&A, coupon, forum, and other niche shapes are deferred to future leaves if needed.
- A runtime site-type DSL or operator-defined site types.
- Cross-cutting refactors of any affected leaf beyond what the site-type extension explicitly requires.
- Backfilling existing networks built under the three-type assumption (operators pick `site_type` per new network).
- Any change that breaks byte-identical determinism on the existing three site types.

## Non-Goals

- Do not invent a site-type DSL. Site types remain a closed enum, just larger.
- Do not break byte-identical determinism on the existing three site types under any inputs.
- Do not add site types whose schema, page-kind enum, or persona archetype shape cannot be cleanly stated up-front.
- Do not extend the orchestrator or content-weaver beyond what the new site type(s) explicitly need.
- Do not flag-gate the rollout in a way that creates a window where one leaf knows the new site type and another does not.

## Deliverables

1. **Leaf 3 extension** (`arch-discover-page-schema`): new cells in `mapping.json`; new template skeletons under `templates/`; new entries in `02-schema/schema.example.json` per new site type covering every page kind; type-purity rule extended to include the new exception (`LocalBusiness` allowed inside `ItemList.itemListElement` on `local_directory.*` and as page entity on `business_detail`).
2. **Leaf 2 extension** (`arch-define-entity` / persona-generator): persona archetype taxonomy gains the new voice family; `inputs.required.site_type` enum extended; determinism contract preserved byte-identically for existing values; archetype-blacklist semantics extended.
3. **Leaf 4 extension** (`arch-randomize-pbn-anatomy`): page-kind enum entries for the new site type(s); per-site-type page-mix band; IA shape; acceptance harness updated; closed-set rule documentation reflects the new enum size.
4. **Leaf 9 extension** (`pbn-quality-audit`): schema-validity check 09 allowlist updated; new audit checks for new site-type invariants (e.g., `ItemList.itemListElement[].@type` must be `LocalBusiness` on `category_listing` and `geo_browse` pages); regression harness with snapshot fixtures for the existing three site types.
5. **Orchestrator extension**: site-type catalog includes the new site type(s); per-site-type configuration entries.
6. **Content-weaver extension** (if applicable): per-site-type prose conventions for the new site type's page kinds (business listings, category descriptions, geo blurbs).
7. **Regression harness**: existing three site types' acceptance fixtures re-run and prove byte-identical output on identical inputs (10 personas × 3 site types × 1 niche+geo = 30 fixtures).
8. **New-site-type acceptance harness**: full page-kind coverage per new site type, validated against the extended `schema.schema.json`.
9. **Cross-leaf enum-identity fixture**: assertion that every affected leaf's `site_type` enum string set is character-identical to the orchestrator's catalog.

## Inputs Reviewed

- `issues/satellite-network/02-skills-content/P-synth-schema-discovery-by-site-type/planning/plan.md` — synthesized; this issue presupposes its design and extends it.
- `issues/satellite-network/02-skills-content/P-draft-randomize-page-anatomy/planning/plan.md` line 39: "Site types are a closed set: `fake_business | review_or_comparison | info_or_blog`. New site types require a new leaf."
- `issues/satellite-network/02-skills-content/P-draft-persona-generator/planning/plan.md` — defines the determinism contract `persona = f(niche, geo, site_type, seed, archetype_blacklist)` and the archetype taxonomy.
- `issues/satellite-network/03-skills-build/P-draft-pbn-quality-audit/planning/plan.md` — defines the schema-validity check 09 allowlist.
- `issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orchestrator/planning/plan.md` — defines the site-type catalog.
- 2026 PBN-and-local-SEO research on site-type diversification: directory (Yelp-clone), news/magazine, Q&A, coupon — directory and news/magazine are the strong candidates; Q&A and coupon are too niche for PBN footprint diversification.

## Findings

1. **The closed-set rule is binding by design.** The existing leaves explicitly closed the enum to avoid runtime expansion. This issue is the legitimate path to expansion: one coordinated cross-leaf change with regression coverage. Bypassing the closed-set rule by smuggling a new site type into individual leaves would break the cross-leaf enum-identity invariant.
2. **`local_directory` is structurally distinct from `review_or_comparison`.** Aggregator has editorial Review voice (`Review.author`, `AggregateRating`); directory is listing-curator with `ItemList`-of-`LocalBusiness` summaries and no Review entities. Schema family is different enough to warrant its own cells, not a flag.
3. **`news_or_magazine` largely overlaps `info_or_blog`.** The schema delta is `NewsMediaOrganization` ⊂ `Organization` and `NewsArticle` ⊂ `Article`. This is a real fork: top-level site_type vs subtype flag. Subtype flag is lower complexity but introduces a new dimension every affected leaf must learn (page-mix bands, archetype taxonomy, audit checks). Top-level is symmetric but heavier surface area. Recommend deferring `news_or_magazine` to a follow-up leaf.
4. **Determinism contract on existing site types is the load-bearing regression risk.** Leaf 2's persona seed includes `site_type` in the hash. If the enum extension changes the hash convention or the archetype-blacklist semantics for the existing values, all existing fixtures regress. The implementation must preserve byte-identical hash output for the existing three values.
5. **Coordinated rollout requires one merge, not a sequence.** A flag-gated sequence creates a window where one leaf knows the new site type and another does not, breaking the cross-leaf enum-identity invariant. One coordinated PR is the safer rollout. The PR is heavy but the surface area is bounded by the deliverables list.
6. **The page-kind enum extension is where most new surface area lives.** Leaf 4's per-site-type IA shape and page-mix band are authored from scratch for `local_directory`. The schema mapping in Leaf 3 follows from the page-kind enum; the audit in Leaf 9 follows from the schema mapping.
7. **`LocalBusiness` exception list grows from 2 to 3.** Currently allowed at top level on `fake_business.*` and as `Review.itemReviewed` on `review_or_comparison.provider_review`. The extension adds: as `ItemList.itemListElement` items on `local_directory.category_listing`/`geo_browse` and as page entity on `local_directory.business_detail`. The audit allowlist must encode all three exceptions explicitly.
8. **Reusing `about` across all four site types is a cleanup opportunity.** All four site types have an `about` page kind. Leaf 3's mapping currently has 4 distinct `about` cells (one per site type) emitting different `Organization`-as-publisher payloads. The extension keeps this pattern (`local_directory.about` → `directory-about.json` template) for ownership clarity, even though the rendered payload may be near-identical to `info_or_blog.about`.

## Decision Framing

The planning consultants must converge on:

1. **Ship `local_directory` only, or `local_directory` + `news_or_magazine`?** Recommend `local_directory` only in this issue; defer `news_or_magazine` because it forks the subtype-vs-top-level question.
2. **If shipping `news_or_magazine`, top-level site_type or `info_or_blog` voice subtype?** Subtype is lower complexity but cross-cutting; top-level is symmetric but heavier surface area. Recommend deferring this decision to a follow-up issue.
3. **`local_directory` page-kind enum.** Recommend: `home`, `category_listing`, `business_detail`, `geo_browse`, `about` (5 cells).
4. **`local_directory` persona archetype family.** Recommend: a listing-curator voice family (3-5 archetypes) separate from publisher and critic voices.
5. **`local_directory` page-mix band.** Recommend: `1 home + 8-20 business_detail + 3-6 category_listing + 1-3 geo_browse + 1 about` → range [14, 30]. Floor enforcement: `business_detail` ≥ 8 to make the directory plausible.
6. **`local_directory` IA shape.** Recommend: hub-and-spoke. `home` is root; `category_listing` is hub; `business_detail` is child of `category_listing`; `geo_browse` is sibling hub; `about` is direct child of `home`.
7. **Regression-test strategy.** Recommend: snapshot fixtures for the existing three site types — same `(niche, geo, site_type, seed)` inputs produce byte-identical artifacts before and after this issue lands. Plus assertion fixtures for cross-leaf enum-identity.
8. **Rollout order and merge strategy.** Recommend: one coordinated PR touching all six affected leaves. Flag-gated sequential rollout creates a cross-leaf enum-drift window the closed-set rule was designed to prevent.
9. **Business-name pool ownership for `local_directory.business_detail` pages.** Recommend: Leaf 4 owns it (analogous to provider-name pool for `provider_review`); Leaf 3 consumes from sitemap.

## Detailed Checklist

### A. Cross-leaf inventory

- [ ] Confirm Leaf 3 synthesis is approved (issue at `I-draft-` or later).
- [ ] Confirm Leaf 2 (`arch-define-entity` / persona-generator) planning brief is the canonical determinism-contract source.
- [ ] Confirm Leaf 4 (`arch-randomize-pbn-anatomy`) planning brief carries the closed-set rule and page-kind enum.
- [ ] Confirm Leaf 9 (`pbn-quality-audit`) planning brief defines the schema-validity check 09 allowlist.
- [ ] Confirm orchestrator (`P-draft-satellite-network-blueprint-orchestrator`) planning brief carries the site-type catalog.

### B. Decisions to lock in synthesis

- [ ] Lock the new-site-type set: `local_directory` only vs `local_directory` + `news_or_magazine`.
- [ ] If `news_or_magazine` is in scope: lock top-level vs subtype.
- [ ] Lock the `local_directory` page-kind enum (target: 5 entries).
- [ ] Lock the `local_directory` IA shape and page-mix band.
- [ ] Lock the persona archetype family for `local_directory`.
- [ ] Lock the regression-test strategy: snapshot fixtures + assertion fixtures.
- [ ] Lock the rollout strategy: one coordinated PR.
- [ ] Lock the business-name pool ownership: Leaf 4.

### C. Leaf 3 (`arch-discover-page-schema`) extensions

- [ ] Extend `mapping.json` with the new cells. For `local_directory`: `home`, `category_listing`, `business_detail`, `geo_browse`, `about`. Each cell declares `template_id`, `top_entity` (`Organization`), `entities`.
- [ ] Extend `forbidden_entities_per_site_type` block: `local_directory: ["LocalBusiness at top level outside business_detail"]`. Allowed exceptions: `LocalBusiness` as `ItemList.itemListElement` items on `category_listing`/`geo_browse`; `LocalBusiness` as the page entity on `business_detail`.
- [ ] Author 5 new template skeletons under `templates/`:
  - `directory-home.json` — `Organization` (publisher) + `WebPage` + `ItemList` (preview of categories or featured businesses)
  - `directory-category-listing.json` — `Organization` (publisher) + `CollectionPage` + `ItemList` of `LocalBusiness` summaries
  - `directory-business-detail.json` — `Organization` (publisher) + `LocalBusiness` (full) + optional `AggregateRating` + optional `Review[]`
  - `directory-geo-browse.json` — `Organization` (publisher) + `CollectionPage` + `ItemList` of `LocalBusiness` summaries filtered by geo
  - `directory-about.json` — `Organization` (publisher) + `AboutPage`
- [ ] Extend `02-schema/schema.example.json` with a `local_directory` reference example covering all 5 page kinds (matches the existing 6+5+4 = 15 pattern by adding 5 = 20 total).
- [ ] Verify type-purity invariants extend cleanly. Negative fixtures: `LocalBusiness` at top level on `local_directory.category_listing` is rejected.
- [ ] Update `slots.md` with any new content-weaver slot names introduced by `local_directory` (e.g., `category_description`, `business_summary`, `geo_blurb`).

### D. Leaf 2 (`arch-define-entity` / persona-generator) extensions

- [ ] Extend `inputs.required.site_type` enum to include `local_directory`.
- [ ] Extend the persona archetype taxonomy with a listing-curator family (3-5 archetypes).
- [ ] Verify the determinism hash: same `(niche, geo, site_type, seed, archetype_blacklist)` for the existing three values produces byte-identical output before and after. Do not change the hash convention or input ordering.
- [ ] Extend the archetype-blacklist semantics if the new family interacts with existing blacklists. Document the interaction.
- [ ] Extend the acceptance harness with a `(niche=hvac, geo=phoenix-az, site_type=local_directory)` 10-invocation fixture.

### E. Leaf 4 (`arch-randomize-pbn-anatomy`) extensions

- [ ] Extend the page-kind enum with the 5 new `local_directory` kinds.
- [ ] Extend the per-site-type page-mix band: `local_directory: 1 home + 8-20 business_detail + 3-6 category_listing + 1-3 geo_browse + 1 about` → range [14, 30]; floor enforcement via mandatory minimum draw of 8 `business_detail`.
- [ ] Extend the IA shape: hub-and-spoke for `local_directory`. `home` is root; `category_listing` is hub; `business_detail` is child of `category_listing`; `geo_browse` is sibling hub; `about` is direct child of `home`.
- [ ] Extend the acceptance harness with a 10-invocation fixture for `local_directory`.
- [ ] Inherit the URL-slug Jaccard threshold from Leaf 9.
- [ ] Update the cross-leaf coordination ask: business names per `business_detail` page come from a directory's per-site business pool (analogous to provider-name pool for `provider_review`); Leaf 3 consumes `sitemap.json[page].business_name`.
- [ ] Update the closed-set rule documentation in `findings`: enum size grows from 3 to 4.
- [ ] Ship a curated business-name pool under `name-pools/businesses/<niche>/<region_or_default>.json`.

### F. Leaf 9 (`pbn-quality-audit`) extensions

- [ ] Extend the schema-validity check 09 allowlist:
  - `LocalBusiness` is allowed at top level on `fake_business.*` (existing)
  - `LocalBusiness` is allowed as `Review.itemReviewed` on `review_or_comparison.provider_review` (existing)
  - `LocalBusiness` is allowed as `ItemList.itemListElement` items on `local_directory.category_listing`/`geo_browse` (new)
  - `LocalBusiness` is allowed as the page entity on `local_directory.business_detail` (new)
- [ ] Add new audit checks for `local_directory`-specific invariants:
  - `ItemList.itemListElement[].@type` must be `LocalBusiness` on `category_listing` and `geo_browse` pages.
  - `geo_browse` page must declare an `addressLocality` filter consistent with the URL slug.
  - `business_detail` page's `LocalBusiness.name` must match the sitemap-emitted `business_name` for that page.
- [ ] Extend the regression harness with snapshot fixtures for the existing three site types: 10 personas × 3 site types × 1 niche+geo = 30 fixtures.

### G. Orchestrator and content-weaver

- [ ] Extend the orchestrator's site-type catalog with `local_directory`.
- [ ] Extend `content-weaver` per-site-type prose conventions for `local_directory` page kinds (business listings, category descriptions, geo blurbs).
- [ ] Verify orchestrator-level cross-leaf enum identity: every affected leaf's `site_type` enum is character-identical to the orchestrator's catalog.

### H. Regression harness for existing three site types

- [ ] Snapshot fixtures: capture byte-identical artifacts for each of:
  - `(niche=hvac, geo=phoenix-az, site_type=fake_business, seed=0x01..0x0a)` × 10 personas
  - `(niche=hvac, geo=phoenix-az, site_type=review_or_comparison, seed=0x01..0x0a)` × 10 personas
  - `(niche=hvac, geo=phoenix-az, site_type=info_or_blog, seed=0x01..0x0a)` × 10 personas
- [ ] After this issue lands, re-run all 30 fixtures and verify byte-identical output across `persona.json`, `sitemap.json`, `02-schema/schema.json`, and any other deterministic per-site artifact.
- [ ] Assertion fixtures: cross-leaf enum-identity check (every leaf's `site_type` enum strings match the orchestrator's catalog character-for-character).

### I. Acceptance harness for new site type

- [ ] `(niche=hvac, geo=phoenix-az, site_type=local_directory, seed=0x01..0x0a)` × 10 personas: each produces a network of ≥14 pages; each page validates against the extended `schema.schema.json`; type-purity holds for the new exceptions.
- [ ] Full page-kind coverage in the acceptance harness's `schema.example.json`: all 5 `local_directory` kinds (home + category_listing + business_detail + geo_browse + about).
- [ ] Negative fixtures: at least one fixture that intentionally violates type-purity (e.g., `LocalBusiness` at top level on `local_directory.category_listing`) and is rejected by the renderer's type-purity assertion.

## Acceptance Criteria

- All existing three site types' acceptance fixtures pass byte-identically before and after this issue lands (30/30 snapshot fixtures green).
- The new site type's acceptance fixtures pass (10/10 invocations × 5 page-kind validations green).
- The type-purity rule extends without violating the existing rules; the audit allowlist explicitly encodes all three `LocalBusiness` exceptions (top-level on `fake_business.*`, `Review.itemReviewed` on `provider_review`, `ItemList.itemListElement` on `local_directory.category_listing`/`geo_browse`, page entity on `local_directory.business_detail`).
- All affected leaves' SKILL.md frontmatter validates against the framework's skill schema.
- Orchestrator catalog includes `local_directory`; cross-leaf enum identity holds character-for-character across every affected leaf.
- Leaf 4's closed-set rule documentation reflects the new enum size (4, not 3).
- No runtime site-type DSL is introduced.
- The single coordinated PR lands atomically; no flag-gated sequential rollout window exists.

## Done Means

- All deliverables exist on disk under the affected leaves' skill folders, the orchestrator, and `content-weaver`.
- Regression harness for existing three site types is green (byte-identical 30/30).
- New site-type acceptance harness is green.
- Cross-leaf enum-identity assertion fixture is green.
- Both planning consultants and both implementation consultants have substantive independent positions and substantive rebuttal addendums.
- The issue is referenced in the orchestrator's site-type catalog change log.

## Addendum Log

- 2026-05-05: Initial planning brief drafted. Issue created in `06-integration/` because the change spans Leaves 2, 3, 4, 9, the orchestrator, and content-weaver — the integration folder is the natural home for cross-leaf coordination work. The expansion was deferred from the schema-discovery synthesis per the user's "no rewrite of previous/following issues" rule and now lands as its own coordinated leaf, validating the closed-set rule in Leaf 4 (new site types require a new leaf).
