<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-ecommerce-prep.md -->
---
skill: arch-create-wireframe
result: DONE
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/parse-list.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/content-parsing-tasks.json
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/digests.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/reads.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/route-facts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/units/united-states--sencha-green-tea.yaml
  - .spec/workspaces/website/context/architecture/ecommerce/unit-specs/manifest.yaml
  - .spec/workspaces/website/context/architecture/ecommerce/unit-specs/_batch-assignments.yaml
local_plans:
  - prep/plan-units
---

# arch-create-wireframe prep: ecommerce

## Summary

Route `prep`, scope ECOMMERCE. Prep built the evidence for the one scope page (`/shop/sencha`), wrote route facts, one unit input, the manifest and batch assignments, and the prep gate passed.

execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route prep names the prep phase."

## Script Lines

Step 1, build-parse-list.ts (exit 0):

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/ecommerce
```

Step 1, dataforseo content-parsing (exit 0):

```
cost: answered 0, reused 11, spent 0, cost_state exact
manifest: manifest-20261124T122458.943-79b2f690.json
EXIT 0
```

Step 1, build-digests.ts (exit 0). No THIN lines printed.

```
DIGESTS 11 pages, 10 usable: .spec/workspaces/website/deliverables/architecture/evidence/ecommerce
```

Step 1, check-evidence.ts (exit 0):

```
OK .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/counts.yaml
```

Step 2, plan-units.ts (exit 0). No FACTS_ONLY or LOCK_NOT_OFFERED lines printed.

```
UNIT united-states--sencha-green-tea /shop/sencha
READ_NOTE /shop/sencha united-states--sencha-green-tea usable_page1 5
ROUTE_FACTS 1 pages, 1 units: .spec/workspaces/website/deliverables/architecture/evidence/ecommerce
```

Step 3, batch-lane.ts fit (exit 0):

```
batch=1 pages=2 size=30294
```

Step 4, check-prep.ts (exit 0):

```
PREP_OK 1 pages
```

Run gates, run-verification-gates.ts (exit 0). Gate `prep-evidence` passed. A rerun executed no further gates.

## Deliverables Created

- `E/route-facts.yaml`: 1 page, `/shop/sencha`, CATEGORY, stem `category`, service `sencha`, no locks, 1 FDA disclosure.
- `E/units/united-states--sencha-green-tea.yaml`: 1 unit, usable page-1 count 5.
- `context/architecture/ecommerce/unit-specs/manifest.yaml` and `_batch-assignments.yaml`: 1 `read-card` unit in batch 1.

## Decisions

- Paths ran project-relative from the repo root, since the handoff's leading `/` means the project root.
- `<max>` = 1.00 from `arch-research-keywords/data/settings.yaml`.

## Handoff Notes

- Next phase `wireframing` runs 1 `read-card` unit (`united-states--sencha-green-tea`).
- READ_NOTE usable_page1 5 is a note for the unit model.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: united-states--sencha-green-tea
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/cards/united-states--sencha-green-tea.yaml
    findings: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/cards/united-states--sencha-green-tea.yaml
local_plans:
  - patterns/topic-card
---

# wireframe-cards-r1-b1

One read-card unit. Call `sections` from 5 usable page-1 results and 10 digests. 15 topics, no locks in the unit. Business-fact subjects (organic certification, organic and decaf options, format, brand heritage) are separate topics with neutral briefs.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-ecommerce-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/topic-map.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/_section-source-map/category.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/_section-source-map/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/wireframes/category.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/wireframes/home.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/wireframes/briefs/category.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/wireframes/briefs/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/wireframes/briefs/category/shop/sencha.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/_wireframe-notes.md
local_plans:
  - finalize/pool-stems
  - definition/section-skeleton
  - finalize/section-traceability
  - finalize/wireframe-merge
---

# arch-create-wireframe finalize: ecommerce

## Summary

Route `finalize`, scope ECOMMERCE, count route `ecommerce`. Finalize pooled and counted the one card, wrote sidecars for `category` (`/shop/sencha`) and `home` (no routes, fixed homepage list), assembled stem lists and briefs, and the traceability gate passed.

execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "definition/section-skeleton", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize names the finalize phase; home has no read with a sections call, so it follows the section skeleton."

## Script Lines

Step 1, pool-cards.ts (exit 0):

```
TOPIC_MAP 15 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/ecommerce/topic-map.yaml
```

Step 1, count-topics.ts (exit 0):

```
COUNTS 15 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/ecommerce
```

Step 1, borrow-candidates.ts (exit 0). No BORROW_CANDIDATE lines printed.

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/ecommerce
```

Step 3, assemble-wireframes.ts (exit 0):

```
NEW /shop/sencha
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/ecommerce/wireframes
```

Traceability, verify-section-traceability.ts --json (exit 0):

```
{"verdict":"PASS","codes":[],"details":[],"reports":["TRUST_FACT_GAP licences","TRUST_FACT_GAP insurance"]}
```

traceability_status: PASS. Reports (non-failing): `TRUST_FACT_GAP licences`, `TRUST_FACT_GAP insurance`.

Run gates, run-verification-gates.ts (exit 0): gate `section-traceability` passed. A rerun executed no further gates.

## Deliverables Created

- Sidecars `W/_section-source-map/category.yaml` (9 sections, 5 waivers, blocks `table`, `faq`) and `home.yaml` (4 default sections).
- Stem lists `W/wireframes/category.md`, `W/wireframes/home.md`.
- Stem briefs `W/wireframes/briefs/category.yaml`, `home.yaml`. Page brief `W/wireframes/briefs/category/shop/sencha.yaml`.
- `W/_wireframe-notes.md`.

## Decisions

- Hosted claim topics: none. No card topic asserting a business fact was hosted.
- Business facts used in sections, each with its record: `category-sidebar` rests on `products/departments/green-tea.md` (Sencha, Matcha). `product-card-grid` rests on `products/sample-products/sencha-100g.md` (Sencha 100 g, 14.00 USD). `trust-signal-bar` rests on `facts/trust.yaml#guarantees` and `pricing_stance`, plus `policies/shipping.md`. The FDA disclosure in `health-benefits` rests on `facts/trust.yaml#disclosures`. Home resolution briefs rest on `business/info.md`, `products/catalog-overview.md`, `facts/trust.yaml` and `policies/shipping.md`.
- Waived claim topics, each naming the record gap: Organic certification (no certification record), Organic and decaf options (no variant record), Loose leaf or tea bags (sub-point "Which format suits whom" implies a bagged format no record lists), Brand history and heritage (sub-points "Origin story" and "Years of experience" have no record), Customer reviews (no review record).
- Tasting notes, origin, cultivar and steaming topics are hosted as sencha-style education. Their resolution briefs say no record states these for the shop's own sencha, so the writer does not attribute them to the product.
- Section tiers: `hero` is `consensus` (winners_with 4 of usable_page1 5). Every other card section is `rare`.
- Blocks: `table` because `origin-and-production` compares steaming levels and cites page 52c9bdf720979813 (price flag, steaming chart heading). `faq` because `faq` cites page b74ecc3d73ed1b24 (question flag).
- No topic is punished or not_offered in counts.yaml, so `punished_bans` is omitted. No borrow candidates, so `borrowed_bans: []`. No locks on the page. No `W/overrides.yaml`.
- `home` has no route-facts page and takes the fixed homepage list, tier `default`.

## Handoff Notes

- `TRUST_FACT_GAP licences` and `insurance` are reports only. The operator may add them to `facts/trust.yaml`.
- Rerunning the read's topic-card unit is not needed: every waived topic is a standalone claim topic.
