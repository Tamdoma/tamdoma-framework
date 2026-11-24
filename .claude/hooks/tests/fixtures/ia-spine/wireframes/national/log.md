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
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/content-parsing-tasks.json
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/route-facts.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/units/united-states--payroll-services-for-small-business.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe: national prep

## Summary

Route `prep`, scope NATIONAL (B2B). Prep built the evidence, wrote route facts for 2 pages, 1 unit input, the manifest and the batch assignments. The prep gate passed and the `prep-evidence` gate passed.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route prep maps to the prep subroutine."
```

## Script Lines

Step 1, parse list (exit 0):

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Step 1, fetch (exit 1, cost $0, no new answers fetched):

```
dataforseo account-wide failure: http 401; https://quickbooks.intuit.com/payroll/: http 401
error: script "integration" exited with code 1
```

Step 1, digests (exit 0, no `THIN` lines):

```
DIGESTS 11 pages, 8 usable: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Step 1, evidence check (exit 0):

```
OK .../evidence/national/parse-list.yaml
OK .../evidence/national/digests.yaml
OK .../evidence/national/reads.yaml
OK .../evidence/national/counts.yaml
```

Step 2, plan units (exit 0):

```
UNIT united-states--payroll-services-for-small-business / /solutions/payroll-processing
READ_NOTE / united-states--payroll-services-for-small-business usable_page1 4
READ_NOTE /solutions/payroll-processing united-states--payroll-services-for-small-business usable_page1 4
ROUTE_FACTS 2 pages, 1 units: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `FACTS_ONLY` or `LOCK_NOT_OFFERED` lines were printed.

Step 3, batch fit (exit 0):

```
batch=1 pages=2 size=30774
```

Step 4, prep gate (exit 0):

```
PREP_OK 2 pages
```

Gates (exit 0): `prep-evidence` passed. Executed set: prep-evidence.

## Deliverables Created

- `E/route-facts.yaml`: `/` (home, stem `home`) and `/solutions/payroll-processing` (SOLUTION, stem `solution`, one disclosure), both on read `united-states--payroll-services-for-small-business`.
- `E/units/united-states--payroll-services-for-small-business.yaml`: one unit shared by both pages, `usable_page1: 4`, no locks.
- `context/architecture/national/unit-specs/manifest.yaml` and `_batch-assignments.yaml`: one `read-card` row, one batch.

## Decisions

- The fetch exit code did not stop prep, per `prep/plan-units` Step 1. Both evidence scripts ran and exited 0.

## Handoff Notes

- The DataForSEO fetch failed with http 401 (account-wide auth failure). The 10 saved answers from the earlier run were reused. `https://quickbooks.intuit.com/payroll/` (`4cf791c1f2b1fd6e`) has only a recorded vendor failure, so `build-digests.ts` marks it not usable. Fixing the DataForSEO credentials and rerunning prep could add that page to the evidence.
- 3 of 11 pages are not usable (`4cf791c1f2b1fd6e`, `7ad384e74cd0d094`, `e6525a8cbc8ab69b`).
- The next phase `wireframing` runs one `read-card` unit.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: united-states--payroll-services-for-small-business
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/national/cards/united-states--payroll-services-for-small-business.yaml
    findings: []
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/cards/united-states--payroll-services-for-small-business.yaml
---

# wireframe-cards-r1-b1

One read-card unit. Call `sections`: 8 usable digests with strong heading overlap. 36 topics written. No locks on this read. Business-fact subjects (pricing, offers, contract terms, support, state coverage, run counts, speed, eligibility, partner, recognition) are their own topics with neutral briefs.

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
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/_section-source-map/home.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/_section-source-map/solution.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/home.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/solution.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/home.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/solution.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/home/index.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes/briefs/solution/solutions/payroll-processing.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/national/_wireframe-notes.md
---

# arch-create-wireframe: national finalize

## Summary

Route `finalize`, scope NATIONAL (B2B), count route `national`. The one card (`united-states--payroll-services-for-small-business`, 36 topics, `call.use: sections`) was pooled and counted. Two sidecars were written (`home`, `solution`), assembly wrote 2 stem lists, 2 stem briefs and 2 page briefs, and the traceability gate passed.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize maps to the three finalize subroutines in order."
```

## Script Lines

Step 1, pool cards (exit 0):

```
TOPIC_MAP 36 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
```

Step 1, count topics (exit 0):

```
COUNTS 36 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Step 1, borrow candidates (exit 0, no candidate lines):

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Step 3, assemble (exit 0):

```
NEW /
NEW /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

No `CHANGED`, `LOCK_NOT_OFFERED`, `FACTS_ONLY`, `BORROWED_BAN` or `PUNISHED_BAN` lines were printed.

Traceability gate (exit 0):

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

`traceability_status: PASS`. No `TRUST_FACT_GAP` report lines.

Run gates (exit 0): `section-traceability` passed. Executed set: section-traceability. A second run recorded the set with nothing left to run.

## Deliverables Created

- `W/_section-source-map/home.yaml`: `/`, sections hero, services-grid, diy-vs-service, industries-served, trust-signals, faq, demo-cta. Blocks `faq`. 5 card topics hosted, 31 waived.
- `W/_section-source-map/solution.yaml`: `/solutions/payroll-processing`, sections hero, feature-grid, how-to-run-payroll, payroll-accuracy, payroll-compliance, contractor-payroll, trust-signals, demo-cta. No blocks. 6 card topics hosted plus the route disclosure, 30 waived.
- `W/wireframes/home.md`, `W/wireframes/solution.md`, both stem briefs and both page briefs, written by `assemble-wireframes.ts`.
- `W/_wireframe-notes.md` with 61 omission waivers.

## Decisions

Business records read whole in this pass: `business/info.md`, `facts/market.yaml`, `facts/trust.yaml`, `industries/overview.md`, `industries/restaurants.md`, `solutions/categories.md`, `solutions/payroll-processing.md`, `solutions/payroll-tax-filing.md`. No `voc/` or `brand/` folder exists. No `W/overrides.yaml` exists.

Hosted claim topic and the records it rests on:

- `Payroll by industry` (home, industries-served): `industries/overview.md` (restaurants, construction contractors) and `industries/restaurants.md` (tip reporting and shift-based pay for restaurant staff). The section brief names only those two industries and states no construction practice.

Record-backed client_fact sections (no card topics):

- home hero: `business/info.md`. home services-grid: `solutions/categories.md`, with `solutions/payroll-processing.md` and `solutions/payroll-tax-filing.md` for the one-line facts.
- solution hero and feature-grid: `solutions/payroll-processing.md`, with `solutions/payroll-tax-filing.md` for filing scope.
- trust-signals on both stems: `facts/trust.yaml` (IRS reporting agent for client filings, errors and omissions insurance, penalty guarantee for its own filing errors).

Other hosted topics are general payroll education with no claim about the business: Doing payroll yourself versus using a service, Choosing a payroll service, General small business payroll questions, Payroll for one-person businesses (home); How to run payroll for a small business, Payroll accuracy and reliability, Payroll compliance requirements, Workers' compensation insurance, Paying contractors and temporary staff, Year-end W-2 and 1099 forms (solution).

Claim topics waived on both stems for a record gap (25), including all four with consensus counts that state product behaviour:

- What a small business payroll service covers: sub-point "Paying employees and contractors", no record says Ledgerline pays contractors.
- Running payroll automatically: sub-point "Automatic pay calculations" and its heading directive, no record.
- Payroll tax filing and deposits: sub-point "Federal, state and local payroll taxes" and deposits, the filing record covers federal and state only.
- Getting started with payroll setup, Switching payroll providers: no record of client setup, migration or onboarding time.
- Employee self-service, time tracking, reports, integrations, mobile, HR and benefits add-ons, payroll as the business grows: no record of those features.
- Pricing, plan options, introductory offers, contract terms, run limits: `facts/trust.yaml` pricing_stance states per-employee monthly pricing only.
- Processing speed, support access, technology partner, eligibility and account access, state coverage (multi-state employees sub-point): no record.
- Customer stories, industry recognition, payroll resources: no testimonials, awards or resource pages in records or the page plan.

Topics hosted on one stem are waived on the other as a fit decision, naming the hosting stem.

No `punished_bans`: every counts row is `punished: false`, and the unbacked claim topics are already removed by waivers. `borrowed_bans: []` on both stems because no candidate lines were printed.

## Handoff Notes

- Every consensus product topic was waived for a record gap. The pages lean on general payroll education and the few record-backed facts. Adding business records (contractor payments, automatic calculations, local tax filing, setup steps, support, integrations, pricing figures) and rerunning finalize would let those topics back in.
- `industries/overview.md` gives construction contractors no payroll fact, so construction gets its name only.
- Sidecars were generated with a helper under `.temp/wireframe/`, which was deleted after use.
