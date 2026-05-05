---
source_type: toxicity_rule
citation_key: toxicity-tier-3
tier_id: "Tier 3"
citation_string: "Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract"
patent_citation_keys:
  - us-7603345
  - us-10235423
patent_citation_strings:
  - "US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system"
  - "US 10,235,423 B2 — Ranking search results based on entity metrics"
---

# Tier 3 Direct Spam Review

## Rule

Assign Tier 3 before stripping when the raw anchor or surrounding link evidence matches a direct spam-signal entry from `kit/spam-signals/`.

Tier 3 also covers the long-form body-scrape-sentinel pattern and competitor-domain-token hits. The competitor-domain rule is active only when `target_site_tokens.competitor_domain_tokens` is non-empty.

Tier 3 rows enter [11]'s candidate pool, but no [16] row writes a disavow line by itself.

## Patent support

- `us-7603345`: US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system
- `us-10235423`: US 10,235,423 B2 — Ranking search results based on entity metrics

## Citation string

Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

