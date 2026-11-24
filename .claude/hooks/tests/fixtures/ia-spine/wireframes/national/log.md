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
  - .spec/workspaces/website/deliverables/architecture/evidence/national/manifest-20261124T144603.792-f10db897.json
  - .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/route-facts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/units/united-states--payroll-services-for-small-business.yaml
  - .spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml
  - .spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe: national prep

## Summary

Route `prep`, scope NATIONAL (B2B). Prep built the evidence, wrote route facts for 2 scope pages, 1 unit input, the unit manifest and batch assignments. Batch fit passed and the `prep-evidence` gate passed with no findings.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route is prep; prep/plan-units is the only prep subroutine."
```

## Deliverables Created

- `E/parse-list.yaml`, `E/content-parsing-tasks.json`
- `E/manifest-20261124T144603.792-f10db897.json` (fetch run record)
- `E/digests.yaml`, `E/reads.yaml`
- `E/route-facts.yaml` (2 pages: `/` stem `home`, `/solutions/payroll-processing` stem `solution`)
- `E/units/united-states--payroll-services-for-small-business.yaml`
- `.spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml`
- `.spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml`

`E` = `.spec/workspaces/website/deliverables/architecture/evidence/national/`.

## Script Lines

### build-parse-list.ts (exit 0)

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/national
```

### dataforseo content-parsing (exit 1)

The runner printed no cost line. Its run record shows `totals.spent: 0` (10 pages reused at $0, 1 failed).

```
dataforseo account-wide failure: http 401; https://quickbooks.intuit.com/payroll/: http 401
error: script "integration" exited with code 1
```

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

### run-verification-gates.ts (exit 0)

```
[tamdoma][INFO][verification-gate-pass] Gate "prep-evidence" passed gateId=prep-evidence skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 0679bb72-a7ae-4230-bd94-8c7bb18614cd/1795531526816; executed: prep-evidence
```

## Decisions

- Handoff paths are project-root relative (`/.spec/...`). Scripts ran from the project root with the leading `/` removed.
- `<specs>` = `.spec/workspaces/website/context/architecture/national/unit-specs/` from `unit_execution.manifest_path_pattern`.
- `<max>` = 1.00 from `arch-research-keywords/data/settings.yaml`.
- The fetch exited 1, so per `prep/plan-units` both evidence scripts ran anyway. Both exited 0.

## Handoff Notes

- The DataForSEO account returned http 401 (account-wide). The QuickBooks page (`4cf791c1f2b1fd6e`) has no saved response and is recorded as a vendor failure, so `build-digests.ts` marked it not usable. Patriot Software and ADP have saved responses with empty page content and are also not usable. The read keeps 8 usable pages, 4 of them on page 1.
- Fixing the DataForSEO credentials and rerunning prep would fetch the QuickBooks page. The other 10 would be reused at $0.
- `E/counts.yaml` and `E/topic-map.yaml` were already in the evidence folder from an earlier run. Prep did not write them. Finalize rewrites both.
- Next phase: `wireframing`, one `read-card` unit in batch 1.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: united-states--payroll-services-for-small-business
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/national/cards/united-states--payroll-services-for-small-business.yaml
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/cards/united-states--payroll-services-for-small-business.yaml
---

# Batch b1 (wireframe-cards-r1-b1)

One read-card unit created. Call `sections`: 4 usable page-1 results, 8 usable digests with overlapping subjects. 34 topics, every digest heading cited once. The read has no locks. Business-fact subjects (pricing plans, contract terms, promotions, run limits, state availability, eligibility, industries, technology partner, awards) are separate topics with neutral briefs.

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

# arch-create-wireframe: national finalize

## Summary

Route `finalize`, scope NATIONAL (B2B), route `national` for `count-topics.ts`. One card (read `united-states--payroll-services-for-small-business`, call `sections`, 34 topics) feeds both stems. Two sidecars were written (`home`, `solution`), assembly wrote 2 stem lists, 2 stem briefs and 2 page briefs, and the traceability gate passed with no reports. 4 card topics are hosted (1 on `home`, 3 on `solution`). 30 topics assert facts about the business that no record backs as stated and are waived on both stems.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route is finalize; the three finalize subroutines run in order."
```

## Deliverables Created

`E` = `.spec/workspaces/website/deliverables/architecture/evidence/national/`, `W` = `.spec/workspaces/website/deliverables/architecture/wireframes/national/`.

- `E/topic-map.yaml`, `E/counts.yaml` (rewritten by script)
- `W/_section-source-map/home.yaml`, `W/_section-source-map/solution.yaml`
- `W/wireframes/home.md`, `W/wireframes/solution.md`
- `W/wireframes/briefs/home.yaml`, `W/wireframes/briefs/solution.yaml`
- `W/wireframes/briefs/home/index.yaml`, `W/wireframes/briefs/solution/solutions/payroll-processing.yaml`
- `W/_wireframe-notes.md`

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 34 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
```

### count-topics.ts (exit 0)

```
COUNTS 34 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No topic is marked `punished` or `not_offered`. Every row is `inconclusive: true`.

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `BORROW_CANDIDATE` lines.

### assemble-wireframes.ts (exit 0, first run)

```
NEW /
NEW /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

No `LOCK_NOT_OFFERED`, `FACTS_ONLY`, `BORROWED_BAN` or `PUNISHED_BAN` lines.

### verify-section-traceability.ts --json (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

`traceability_status: PASS`. No `TRUST_FACT_GAP` reports.

### run-verification-gates.ts (exit 0)

```
[tamdoma][INFO][verification-gate-pass] Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 2ab5f65f-c0be-4642-9464-e3fb83ac2ce5/1795531761740; executed: section-traceability
```

## Decisions

Business records read whole: `business/info.md`, `facts/market.yaml`, `facts/trust.yaml`, `industries/overview.md`, `industries/restaurants.md`, `solutions/categories.md`, `solutions/payroll-processing.md`, `solutions/payroll-tax-filing.md`. There is no `W/overrides.yaml`.

Stems:

- `home` (HOME, route `/`) and `solution` (SOLUTION, route `/solutions/payroll-processing`) from route facts. No split stems. Both pages share the one read, so each neutral card topic is hosted on one stem and waived on the other to avoid duplicate content: `Doing payroll yourself versus using a service` on `home`, the cost, choosing and FAQ topics on `solution`.
- The fixed homepage list does not apply because `home` has a read with a `sections` call.

Hosted card topics. None asserts a fact about the business:

- `Doing payroll yourself versus using a service` (home `diy-vs-service`, consensus, 3/4 winners): general decision content.
- `How much payroll services cost` (solution `payroll-cost`, rare, 2/4): market pricing models. Its brief allows one own-pricing statement, resting on `facts/trust.yaml` `pricing_stance` (per-employee monthly pricing, published on the pricing page).
- `Choosing the best payroll service` (solution `choosing-payroll-service`, rare, 1/4): general buyer criteria.
- `Frequently asked payroll questions` (solution `faq`, rare, 1/4): general answers. The route-facts disclosure text is hosted in the same section (source `facts/trust.yaml#disclosures`).

Client-fact sections and the records behind them:

- `hero` (both stems) and `service-area-map` (home): `business/info.md` (payroll and HR software for small employers, employers in New York, New Jersey and Pennsylvania).
- `services-grid` (home): `solutions/categories.md` (payroll processing, payroll tax filing, employee onboarding).
- `service-intro` (solution): `solutions/payroll-processing.md` (weekly, biweekly and monthly payroll with direct deposit).
- `trust-signals` (both stems): `facts/trust.yaml` (IRS reporting agent, errors and omissions insurance, tax penalty guarantee for its own filing errors).
- `industries-served` (home): `industries/overview.md` (restaurants, construction contractors), with the restaurant detail from `industries/restaurants.md` (tip reporting, shift-based pay).
- `cta-banner` (both stems): tier `default`, no claim about trials, demos or offers.

Waived claim topics (30, same on both stems). Each topic, or a sub-point the page would state as Ledgerline practice, has no record that states it as written. Topics waived whole for one sub-point: `What a small business payroll service handles` (contractor payments, automation), `Payroll tax calculation, payment and filing` (local taxes, deposits, filing schedule), `Payroll compliance` (new hire reporting, ACA/HIPAA/ERISA), `Pricing plans and fees` (price, inclusions, hidden fees), `Steps to run payroll` (run workflow), `Getting started and setup` (setup time), `Payroll accuracy and reliability` (on-time pay), `Scaling payroll as the business grows` (temporary and seasonal staff), `Payroll for sole owners and very small teams` (owner pay), `Industries served` (seasonal work), `State availability` (multi-state employees), `Who can use the service` (required accounts). The other 18 have no record at all. Each waiver names the gap in its sidecar `reason`.

Blocks:

- `home`: `faq`. The `diy-vs-service` topic cites headings on pages 04e0cc053e5bbb08, 0a7f36b66eb75d14 and efdfd678f64b2eff, which all carry the `question` flag.
- `solution`: `table`. The `payroll-cost` topic cites pages 9e0ae8fc71746942 and efdfd678f64b2eff, which carry the `price` flag. The `faq` section cites pages d360281cc78b8984 and b226e063dbd6cde2, which do not carry the `question` flag, so no `faq` block.

Bans: `borrowed_bans: []` on both stems (0 candidates). No `punished_bans` (no counts row is punished).

## Handoff Notes

- Only 4 of 34 card topics reach the briefs. The business records are thin: they back the offering, service area, industries, trust facts and pricing model, but say nothing about support, setup, forms, self-service, integrations or contracts. Adding those facts as business records and rerunning finalize would let the waived topics be hosted.
- The read still lacks the QuickBooks page (DataForSEO http 401 in prep). Counts are all `inconclusive`.
- Next phase: content writing reads the page briefs under `W/wireframes/briefs/`.
