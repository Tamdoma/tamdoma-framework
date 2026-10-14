---
source_type: toxicity_rule
citation_key: toxicity-tier-2
tier_id: "Tier 2"
citation_string: "Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract"
patent_citation_keys:
  - us-8577893
patent_citation_strings:
  - "US 8,577,893 B1 — Ranking based on reference contexts"
parameters:
  commercial_intent_tokens:
    - cheap
    - discount
    - best price
    - free shipping
    - buy now
    - promo
    - coupon
    - deal
---

# Tier 2 Programmatic Concatenation Review

## Rule

Assign Tier 2 when the residual combines two or more service, location, or commercial-intent tokens (the latter from `parameters.commercial_intent_tokens`) in a pattern that reads like generated keyword concatenation rather than a natural brand, URL, or editorial phrase.

Tier 2 rows enter [11]'s candidate pool, but they still require a second detector before any upload line can render.

## Patent support

- `us-8577893`: US 8,577,893 B1 — Ranking based on reference contexts

## Citation string

Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract

