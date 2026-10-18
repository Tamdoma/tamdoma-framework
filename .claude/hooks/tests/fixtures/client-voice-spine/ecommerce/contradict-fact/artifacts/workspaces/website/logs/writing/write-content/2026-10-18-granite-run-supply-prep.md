---
skill: write-content
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kitchen.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/cooler-tote.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kit.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Prep log: granite-run-supply

Handoff `ecommerce-prep-001`, route `prep`, scope ECOMMERCE. Ran `prep/extract-unit-specs`, then `prep/init-manifest`.

## Result

4 units: 1 category-page (camp-kitchen), 3 product-page (pantry-pack, cooler-tote, camp-kit). 1 batch of 4.

- `batch-lane.ts fit`: exit 0, `batch=1 pages=3 size=63807`. Candidate published as `_batch-assignments.yaml`. A re-run against the published file also passed.
- `check-purchase-facts.ts` exit 0 for all three product specs.
- `check-voc-research.ts`: `usable`.

## Voice and customer words

- Voice sources: `/.spec/shared/business/brand/voice.md` only. `brand/approved-copy.md` does not exist. No neutral-draft approval was needed.
- Customer words: `/.spec/shared/business/voc/research.md`. No no-customer-words approval was needed.
- Manifest `source_paths` for every unit: voice.md, then voc/research.md.

## Steps not applicable

- Team block skipped: `team/overview.md` is absent, and team is mandatory only for the local and national content types.
- Local framing (2.6c), legal sources (2.8) and area facts (5b) skipped: ecommerce scope, no legal pages, no `facts/local.md`.
- Canonical-entity scan (2.6b): no IA-owned entity arrays in any spec.
- Render-ready labels (2.6d): all primary-entity labels come from IA page names and product records.

## Data gaps

- info camp-kitchen (category-page) inputs.content_research: null, no `content_research_path` handed off.
- info pantry-pack, cooler-tote, camp-kit (product-page) inputs.content_research: null, same reason.
- No warnings.

## Decisions

- `internal_links` come from the wireframe contracts, since the IA has no link map: category product-guide links to each product route, product cta links back to the category.
- `category_hierarchy` is `["Camp Kitchen"]`. The IA has one flat category and no root or parent.
- The category spec carries no product array (IA-owned entity). The per-product facts the product-guide section needs are in `category_description_points` as text, taken from the product records.
- Spec keys in `product_specifications` use the record's own labels.

## Open

- Pantry Pack: the record description says "Nine shelf-stable meals ... two people eat well for four days" and "Swap any pouch for a second of another kind". The sale unit is a case of 24 pouches, and voice.md bars quantity claims the supplier spec sheet does not carry. These lines are not in the spec. The owner should confirm or correct the record.
- Cooler Tote: "holds two 2-litre bottles upright plus a small lidded box" and "a full day of prepped ingredients for four people" come from the record description, not the supplier spec sheet. They are carried as written. The owner should confirm them against voice.md's capacity rule.
- `target_word_count` is null on all units. No targets file was handed off.
