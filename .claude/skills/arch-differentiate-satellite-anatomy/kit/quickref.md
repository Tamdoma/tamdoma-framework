---
version: "1.0.0"
skill: arch-differentiate-satellite-anatomy
---

# Randomize satellite network Anatomy Quick Reference

Default-loaded context for arch-differentiate-satellite-anatomy.

## Invocation

Pass site_type, niche, geography, seed, persona_path, providers_path, and outputs.sitemap_path through a handoff JSON. The v1 data surface supports niche hvac and geography phoenix-az.

## Route Keys

| route | pool path |
|---|---|
| default | data/slug-pools/<niche>/<page_kind>/default.json |
| by_archetype | data/slug-pools/<niche>/<page_kind>/<persona.brand_archetype>.json |

Slug-pool routes cover the kinds without page records. The record kinds article, topic_hub, topn_list, and comparison read pool_paths.page_records_path instead: sections and their child pages are selected together in one seeded combination search over exact group matches, so a feasible pool never halts on draw order. Missing slug pools halt with SLUG_POOL_MISSING. The skill never substitutes default for by_archetype.

## Page Records

Each record carries record_id (equal to its slug), subject, title, slug, group, page_kind, and route_key. A record-backed page takes its slug and display_title from the record, persists record_id, subject, and group, and parents by group: article under the topic_hub of its group, comparison under the topn_list of its group. question_detail display titles come from the question text, topic_cluster titles from the topic text, and provider_review, service_city, and geo_cluster take provider_name, city, and geo_scope respectively; about takes persona.editorial_identity.about_title when present and otherwise titleize(slug), while other slug-pool kinds keep titleize(slug). topic_cluster also persists group. provider_review and service_city order their rule-named parents by sha256(seed + slug) ascending and assign children round-robin across that order, per the _selection block in parent-child-rules.json. A selection with no feasible group assignment halts PAGE_RECORD_GROUP_CAPACITY naming site, page kind, need, and have.

## Review IA

review_or_comparison uses hub-and-spoke structure. topn_list pages sit below home; provider_review and comparison pages sit below topn_list hubs.

Provider names come from the providers file at providers_path (shape per data/providers.schema.json), not a slug pool. The skill selects the geography where target_city equals geography.city, then excludes providers whose maps_read.outcome is no_listing from ranking.order to form the drawable order. It draws provider_review names as drawable_order.slice(0, count) in order. topn_list pages carry the full drawable order in providers.

## Jaccard Boundary

Production runtime reads the Leaf 9 threshold contract or halts with JACCARD_THRESHOLD_UNAVAILABLE. The test fixture under test/fixtures is dev-only and must never be read by production runtime.

## Downstream Consumers

Leaf 3 reads page_kind, url_path, provider_name, and city. Leaf 5 reads url_path for link targets. Leaf 6 reads url_path for image folders. Leaf 10 reads pages for content files.

## Failure Modes

See process.md for SLUG_POOL_MISSING, SLUG_POOL_TOO_SMALL, NEIGHBORHOOD_POOL_TOO_SMALL, PROVIDERS_SCHEMA_INVALID, PROVIDER_GEOGRAPHY_MISSING, PROVIDER_POOL_TOO_SMALL, PROVIDER_SLUG_COLLISION, PAGE_RECORD_POOL_TOO_SMALL, PAGE_RECORD_GROUP_CAPACITY, SCHEMA_VALIDATION_FAILED, and JACCARD_THRESHOLD_UNAVAILABLE. PROVIDER_POOL_TOO_SMALL means the drawable order, after excluding no_listing providers, is shorter than the provider_review count. PAGE_RECORD_POOL_TOO_SMALL means a record or QA pool is smaller than the drawn count; detail carries site_id, page_kind, pool_size, required.
