---
version: "1.0.0"
skill: arch-differentiate-satellite-anatomy
---

# Randomize satellite network Anatomy Quick Reference

Default-loaded context for arch-differentiate-satellite-anatomy.

## Invocation

Pass site_type, niche, geography, seed, persona_path, and outputs.sitemap_path through a handoff JSON. The v1 data surface supports niche hvac and geography phoenix-az.

## Route Keys

| route | pool path |
|---|---|
| default | data/slug-pools/<niche>/<page_kind>/default.json |
| by_archetype | data/slug-pools/<niche>/<page_kind>/<persona.brand_archetype>.json |

Missing pools halt with SLUG_POOL_MISSING. The skill never substitutes default for by_archetype.

## Review IA

review_or_comparison uses hub-and-spoke structure. topn_list pages sit below home; provider_review and comparison pages sit below topn_list hubs.

## Jaccard Boundary

Production runtime reads the Leaf 9 threshold contract or halts with JACCARD_THRESHOLD_UNAVAILABLE. The test fixture under test/fixtures is dev-only and must never be read by production runtime.

## Downstream Consumers

Leaf 3 reads page_kind, url_path, provider_name, and city. Leaf 5 reads url_path for link targets. Leaf 6 reads url_path for image folders. Leaf 10 reads pages for content files.

## Failure Modes

See process.md for SLUG_POOL_MISSING, SLUG_POOL_TOO_SMALL, NEIGHBORHOOD_POOL_TOO_SMALL, PROVIDER_POOL_TOO_SMALL, SCHEMA_VALIDATION_FAILED, and JACCARD_THRESHOLD_UNAVAILABLE.
