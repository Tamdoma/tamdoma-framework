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
local_plans: []
---

# Prep log: granite-run-supply

Route: prep (`prep/extract-unit-specs`, then `prep/init-manifest`). Handoff `ecommerce-prep-001`. Scope ECOMMERCE.

## Result

4 unit specs, internal links map, manifest and published `_batch-assignments.yaml`. No pages written (prep only).

- category-page: camp-kitchen
- product-page: pantry-pack, cooler-tote, camp-kit

## Voice and customer words

- Step 0: `brand/approved-copy.md` does not exist. `voice_sources` = `[/.spec/shared/business/brand/voice.md]`. `neutral_draft_approval` = null (not needed).
- Step 0b: `check-voc-research.ts` returned `usable`. `voc.research_path` = `/.spec/shared/business/voc/research.md`, `no_customer_words_approval` = null.

## Checks

- Step 2.6b canonical entity enumeration: no violations.
- Step 2.6d render-ready labels: all four units have IA page names (Pantry Pack, Cooler Tote, Camp Kitchen Kit, Camp Kitchen). No halt.
- `team/overview.md` absent. Not required: product and category pages are not in the in-scope content types for the team rule.
- Step 5b area facts: skipped (ECOMMERCE scope, no `facts/local.md`).
- `batch-lane.ts fit`: exit 0, `batch=1 pages=3 size=62319`. Candidate published as `_batch-assignments.yaml` (1 batch, 4 units, contiguous).

## Data gaps

- info camp-kitchen (category-page) inputs.content_research: null, no `content_research_path` given.
- info pantry-pack (product-page) inputs.content_research: null, same reason.
- info cooler-tote (product-page) inputs.content_research: null, same reason.
- info camp-kit (product-page) inputs.content_research: null, same reason.

## Decisions

- Product specs carry each record's `purchase_facts` block verbatim (state, value, source) plus a `shipping` line, so writers need not read product records. Sale quantity, storage and bundle fulfilment already appear in `product_features` and `product_specifications`.
- Internal links: the IA has no link map. Each product links to its category and the two sibling products. The category links to all three products. Anchor text is the IA page name.
- Category `category_hierarchy` is `["Camp Kitchen"]`: the IA has one top-level category and no parent label.

## Record conflicts left out of specs (owner review suggested)

- Pantry Pack record description says "Nine shelf-stable meals ... two people eat well for four days". The sale unit is a case of 24 pouches (supplier spec sheet). The nine-meal and serving claims have no spec-sheet source and contradict the unit. Left out, along with per-type pouch counts and "swap any pouch for a second of another kind". Voice file bars quantity claims the spec sheet does not carry.
- Cooler Tote record fit claims (two 2-litre bottles plus a small lidded box, a day of prepped ingredients for four) have no spec-sheet source. Left out. Capacity is the 28 litres only. The "overnight in a car, not a three-day cooler" limit is kept.
- Camp Kitchen Kit record "cook on for a week" and "fit one plastic crate" size claims have no spec-sheet source. Left out.
- Cooler Tote storage "store at 4-8 °C" is carried as recorded. The VOC question asks whether the tote must go in a fridge or can sit in a car overnight. The record does not say what the 4-8 °C applies to. Writers must not expand it.
