---
parent_skill: dev-cf-domain-purchase
---

# Generate Slug Candidates

Generate deterministic exact-match, partial-match, branded, and operator-supplied candidates.

- Seed exact/partial/branded generation from `sha256(network_id|site_id|"slug-gen-v1")`.
- Advance regeneration with `slug-gen-v1-regen-N`.
- Preserve `slug_generation_seed` in the purchase log.
- Parse operator-supplied candidates through the schema boundary before merging.
- Send format-invalid candidates to `candidates_filtered_pre_approval[]` with `reason: "format_invalid"`.
