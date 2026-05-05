---
source_type: toxicity_rule
citation_key: toxicity-tier-1
tier_id: "Tier 1"
citation_string: "Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract"
patent_citation_keys:
  - us-8577893
  - us-8407231
patent_citation_strings:
  - "US 8,577,893 B1 — Ranking based on reference contexts"
  - "US 8,407,231 B2 — Document scoring based on link-based criteria"
---

# Tier 1 Exact-Match Keyword Review

## Rule

Assign Tier 1 when the free-text residual equals or contains one target service token after target-owned URL, domain, and brand evidence has been stripped by `libraries/free-text-stripping.md`.

Tier 1 is a review signal. It cannot authorize a disavow render by itself and is subject to [11]'s two-detector consensus gate.

## Patent support

- `us-8577893`: US 8,577,893 B1 — Ranking based on reference contexts
- `us-8407231`: US 8,407,231 B2 — Document scoring based on link-based criteria

## Citation string

Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract

