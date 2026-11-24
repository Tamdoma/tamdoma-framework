<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-national-prep.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - prep/plan-units
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/content-parsing-tasks.json
  - .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/route-facts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/units/united-states--payroll-services-for-small-business.yaml
  - .spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml
  - .spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe prep (national)

## Summary

Route `prep`, scope NATIONAL (B2B). Libraries: `section-patterns.md` + `national-section-patterns.md`. Prep built the evidence, wrote route facts for 2 pages, 1 unit input, the manifest and batch assignments. The prep gate passed.

coverage: complete

## Script Lines

### build-parse-list.ts (exit 0)

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/national
```

### dataforseo content-parsing (exit 1)

```
dataforseo account-wide failure: http 401; https://quickbooks.intuit.com/payroll/: http 401
error: script "integration" exited with code 1
```

Cost: $0 spent (fetch manifest `manifest-20261124T140550.086-9f8e5784.json`, totals.spent 0). The other 10 pages were reused saved answers at $0. The 401 was an account-wide credential failure on the one page with no saved answer.

### build-digests.ts (exit 0)

```
DIGESTS 11 pages, 8 usable: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `THIN` lines.

### check-evidence.ts (exit 0)

```
OK .spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
```

### plan-units.ts (exit 0)

```
UNIT united-states--payroll-services-for-small-business / /solutions/payroll-processing
READ_NOTE / united-states--payroll-services-for-small-business usable_page1 4
READ_NOTE /solutions/payroll-processing united-states--payroll-services-for-small-business usable_page1 4
ROUTE_FACTS 2 pages, 1 units: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `FACTS_ONLY` or `LOCK_NOT_OFFERED` lines.

### batch-lane.ts fit (exit 0)

```
batch=1 pages=2 size=30574
```

### check-prep.ts (exit 0)

```
PREP_OK 2 pages
```

### run-verification-gates.ts

```
Gate "prep-evidence" passed
executed: prep-evidence
```

Second run executed nothing new: complete set.

## Deliverables Created

- `E/route-facts.yaml`: `/` (stem `home`) and `/solutions/payroll-processing` (stem `solution`, one disclosure).
- `E/units/united-states--payroll-services-for-small-business.yaml`: one unit shared by both pages.
- `.spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml` and `_batch-assignments.yaml`: one `read-card` row, status pending.

## Decisions

- Script paths were passed project-root relative (`.spec/...`), run from the project root.
- Prep continued after the fetch exit 1, as the subroutine requires. `build-digests.ts` accepted the parse list and counted 8 of 11 pages usable.

## Handoff Notes

- The DataForSEO credentials return http 401. The QuickBooks page has no usable content because of it. Fix the credentials and rerun prep to recover that page.
- The page plan holds 2 routes, so 1 of the 5 competition reads is used.
- Next phase: `wireframing` runs 1 `read-card` unit in batch 1.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: united-states--payroll-services-for-small-business
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/architecture/evidence/national/cards/united-states--payroll-services-for-small-business.yaml
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/national/cards/united-states--payroll-services-for-small-business.yaml
---

# Batch b1 (wireframe-cards-r1-b1)

One read-card unit. Card written with `call.use: sections` from 8 usable digests (usable_page1 4). 27 topics, no locks in the unit.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-national-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
  - finalize/section-traceability
  - finalize/wireframe-merge
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/_section-source-map/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/_section-source-map/solution.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/home.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/solution.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/solution.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/home/index.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/solution/solutions/payroll-processing.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/national/_wireframe-notes.md
---

# arch-create-wireframe finalize (national)

## Summary

Route `finalize`, scope NATIONAL (B2B). Libraries: `section-patterns.md` + `national-section-patterns.md`. One card (27 topics) from read `united-states--payroll-services-for-small-business` feeds both pages. Two sidecars written (`home`, `solution`), stem lists and briefs assembled, traceability gate PASS, notes written.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Route finalize lists these three subroutines in order."
```

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 27 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
```

### count-topics.ts --route national (exit 0)

```
COUNTS 27 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Every row: `usable_page1 4`, `punished: false`, `not_offered: false`, `inconclusive: true`.

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/national/
```

No `BORROW_CANDIDATE` lines. Both pages have their own read.

### assemble-wireframes.ts (exit 0)

```
NEW /
NEW /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

### verify-section-traceability.ts --json (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` report lines.

### run-verification-gates.ts

```
Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
executed: section-traceability
```

Second run executed nothing new: complete set.

## Deliverables Created

- Sidecars: `home` (7 sections, 24 waivers), `solution` (8 sections, 23 waivers). Both `borrowed_bans: []`, no `punished_bans`.
- Stem lists: `home.md` (hero, services-grid, industry-payroll, trust-signals, payroll-diy-vs-service, choosing-a-provider, cta-banner) and `solution.md` (hero, service-intro, industry-payroll, trust-signals, payroll-diy-vs-service, choosing-a-provider, payroll-how-to, cta-banner).
- Stem briefs and page briefs for `/` and `/solutions/payroll-processing`.
- `_wireframe-notes.md`.

## Decisions

Business records read whole: `business/info.md`, `facts/market.yaml`, `facts/trust.yaml`, `industries/overview.md`, `industries/restaurants.md`, `solutions/categories.md`, `solutions/payroll-processing.md`, `solutions/payroll-tax-filing.md`. No `voc/` or `brand/` folder exists.

Hosted claim topic and its records:

- `Payroll for specific industries` (both stems): `industries/restaurants.md` (tip reporting and shift-based pay for restaurant staff) and `industries/overview.md` (restaurants and construction contractors as target industries). The brief limits pay-pattern content to restaurants.

Hosted neutral topics (no business claim): `Doing payroll yourself versus using a service` (consensus, 3/4), `Choosing a payroll service` (rare, 2/4), `How to do payroll for a small business` (rare, 2/4, solution only). Their briefs tell the writer to keep them general.

Client-fact and default sections:

- `service-intro` (solution): `solutions/payroll-processing.md`, weekly, biweekly and monthly payroll with direct deposit.
- `services-grid` (home): `solutions/categories.md`, three category names.
- `trust-signals` (both): `facts/trust.yaml`, IRS reporting agent, E&O insurance, filing-error penalty guarantee. On solution it also hosts the route-facts disclosure, which assembly sources to `facts/trust.yaml#disclosures`.
- `hero` and `cta-banner` (both): tier `default`. Their briefs state only the service area from `business/info.md` and make no offer.

Waived claim topics (23 per stem, reasons in the sidecars): every other card topic asserts a feature, term or proof point no record states, or holds such a sub-point. Main gaps: contractor payments, payday timing, local taxes and ACA, W-2/1099/I-9 forms, multi-state payroll, base fee, contract terms, discounts, plan tiers, owner-only payroll, setup and migration, support channels, self-service, reports, integrations, time tracking, benefits, seasonal staff, mobile app, platform partner, testimonials, awards, resources.

Fit waiver: `How to do payroll for a small business` on home, hosted on solution.

Blocks: `table` (payroll-diy-vs-service compares two options, cited pages `0a7f36b66eb75d14` and `efdfd678f64b2eff` carry `price`) and `faq` (hosted topics cite `question`-flagged pages `04e0cc053e5bbb08`, `0a7f36b66eb75d14`, `efdfd678f64b2eff`). No hosted topic cites a `steps`-flagged heading.

Tiers: consensus when `winners_with` > half of `usable_page1` (4).

## Handoff Notes

- The record gap leaves both pages thin. Core payroll topics (what the service covers, running payroll, tax filing) are waived because one sub-point each goes beyond the records. Two ways to regain them: add the missing facts with `admin-add-business-records`, or rerun the read's topic-card unit so claims become separate topics and the neutral points survive.
- `facts/trust.yaml` backs the tax-filing guarantee and IRS agent status, so a payroll tax filing topic would host once its local-tax and ACA sub-points are split off or backed.
- No `W/overrides.yaml` exists.
