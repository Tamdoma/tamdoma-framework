<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-national-prep.md -->
---
skill: arch-create-wireframe
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/content-parsing-tasks.json
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/route-facts.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/units/united-states--payroll-services-for-small-business.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml
local_plans:
  - prep/plan-units
---

# arch-create-wireframe prep: national

## Summary

Route `prep` ran `prep/plan-units` end to end. Scope NATIONAL (B2B). Every prep script exited 0 except the content-parsing fetch, which failed with HTTP 401. The skill runs the evidence scripts regardless of the fetch exit code, and `build-digests.ts` accepted the saved responses (11 pages, 8 usable). The prep gate passed with no findings.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route is prep; the phase table maps it to prep/plan-units."
```

## Script Lines

### Step 1: Build The Evidence

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Fetch (`bun run integration dataforseo content-parsing --max-cost 1.00`):

```
dataforseo account-wide failure: http 401; https://quickbooks.intuit.com/payroll/: http 401
error: script "integration" exited with code 1
```

Cost line: none printed. Exit 1.

```
DIGESTS 11 pages, 8 usable: .spec/workspaces/website/deliverables/architecture/evidence/national
OK .spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
```

THIN notes: none printed.

### Step 2: Plan The Units

```
UNIT united-states--payroll-services-for-small-business / /solutions/payroll-processing
READ_NOTE / united-states--payroll-services-for-small-business usable_page1 4
READ_NOTE /solutions/payroll-processing united-states--payroll-services-for-small-business usable_page1 4
ROUTE_FACTS 2 pages, 1 units: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `FACTS_ONLY` or `LOCK_NOT_OFFERED` lines.

### Step 3: Batch Fit

```
batch=1 pages=2 size=30574
```

### Step 4: Prep Gate

```
PREP_OK 2 pages
```

`run-verification-gates.ts --handoff`: `prep-evidence` passed. The rerun reported the gate set recorded with nothing left to execute.

## Deliverables Created

- `E/route-facts.yaml`: 2 pages (`/` home, `/solutions/payroll-processing` solution), both `kind: read` on `united-states--payroll-services-for-small-business`.
- `E/units/united-states--payroll-services-for-small-business.yaml`: the single unit, shared by both pages.
- `<specs>/manifest.yaml` and `<specs>/_batch-assignments.yaml`: one `read-card` row, one batch.

## Decisions

- Scripts were run with project-relative paths from the project root. The handoff's leading-`/` paths are project-root paths, and the scripts read plain filesystem paths (an absolute `/.spec/...` gave ENOENT).
- The fetch 401 did not stop prep, per Step 1. Every parse-list page already had a saved response.

## Handoff Notes

- The DataForSEO credentials returned HTTP 401. A rerun that needs fresh fetches will fail until the credentials are fixed.
- The page plan holds 2 pages, so only 1 of the 5 competition reads is used.
- Next phase: `wireframing` runs one `read-card` unit through arch-template-build-batch.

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
    findings: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/national/cards/united-states--payroll-services-for-small-business.yaml
local_plans:
  - patterns/topic-card
---

# Batch b1 (wireframe-cards-r1-b1)

One read-card unit. The card call is `sections`: 4 usable page-1 results and 8 usable digests share consistent subjects. 32 topics were written. The read has no locks. Business-fact subjects (pricing, contract terms, offers, run limits, state coverage, support, eligibility, platform partner) are separate topics with neutral briefs.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-national-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
coverage: complete
units: []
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
local_plans:
  - finalize/pool-stems
  - finalize/section-traceability
  - finalize/wireframe-merge
---

# arch-create-wireframe finalize: national

## Summary

Route `finalize` ran `finalize/pool-stems`, `finalize/section-traceability` and `finalize/wireframe-merge` in order. Scope NATIONAL (B2B), count route `national`. Two stems, `home` and `solution`, one route each, both on the read `united-states--payroll-services-for-small-business` (call `sections`). Every script exited 0. The traceability gate passed. Of the card's 32 topics, 4 general topics are hosted and 28 claim topics are waived on both stems for missing business records.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route is finalize; the phase table maps it to these three subroutines in order."
```

## Script Lines

### pool-stems Step 1

```
TOPIC_MAP 32 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
COUNTS 32 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/national
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `BORROW_CANDIDATE` lines. No topic is marked `punished` or `not_offered` in `E/counts.yaml`.

### pool-stems Step 3

```
NEW /
NEW /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

No `CHANGED`, `LOCK_NOT_OFFERED`, `FACTS_ONLY`, `BORROWED_BAN` or `PUNISHED_BAN` lines.

### section-traceability

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

`traceability_status: PASS`. No `TRUST_FACT_GAP` reports.

### Run gates

```
[tamdoma][INFO][verification-gate-pass] Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt bdabf06b-494d-496c-8a61-7af1eef95595/1795536731516; executed: section-traceability
run-verification-gates: arch-create-wireframe gates recorded for attempt bdabf06b-494d-496c-8a61-7af1eef95595/1795536731516
```

## Deliverables Created

- Sidecars `W/_section-source-map/home.yaml` and `W/_section-source-map/solution.yaml`.
- Stem lists `W/wireframes/home.md` (hero, services-grid, faq, trust-signals, cta-banner) and `W/wireframes/solution.md` (hero, process-steps, trust-signals, faq, cta-banner).
- Stem briefs `W/wireframes/briefs/home.yaml`, `W/wireframes/briefs/solution.yaml`.
- Page briefs `W/wireframes/briefs/home/index.yaml`, `W/wireframes/briefs/solution/solutions/payroll-processing.yaml`.
- `W/_wireframe-notes.md` with 30 omission waivers per stem.

## Decisions

Business records read whole: `business/info.md`, `facts/market.yaml`, `facts/trust.yaml`, `industries/overview.md`, `industries/restaurants.md`, `solutions/categories.md`, `solutions/payroll-processing.md`, `solutions/payroll-tax-filing.md`. No `voc/` or `brand/` folder exists.

1. Hosted claim topics: none. No card topic that asserts a business fact has a record behind it as written, so all 28 are waived on both stems, each reason naming the missing record or the unbacked sub-point (`W/_wireframe-notes.md` §Omission Waivers). Examples: "Payroll tax filing and compliance" names local taxes, deposits and ACA reporting, while `solutions/payroll-tax-filing.md` states federal and state filing for NY, NJ and PA only. "States where payroll is available" fails on the sub-point "Employees in more than one state". "Payroll by industry" fails on "Shift and hourly workers", which goes wider than the restaurant shift-pay record.
2. Hosted card topics are general and state nothing about this business: "Doing payroll yourself versus using a service" and "Choosing a payroll service" on the home `faq`, "How small business payroll works" on solution `process-steps`, "What a payroll service typically costs" on solution `faq`. The solution `faq` brief may mention per-employee monthly pricing, which rests on `facts/trust.yaml` `pricing_stance`.
3. The two stems share one read, so the four general topics are split between them instead of repeated. Each stem waives the other's two as hosted on the other page.
4. Business facts reach the pages through `client_fact` sections: home `hero` on `business/info.md`, home `services-grid` on `solutions/categories.md`, solution `hero` on `solutions/payroll-processing.md`, `trust-signals` on both stems on `facts/trust.yaml`. Each brief restates its record without widening it.
5. The solution page disclosure is hosted in `process-steps`, next to the tax registration walkthrough.
6. Section tiers: home `faq` and solution `process-steps` are `consensus` (first topic held by 3 of 4 winners). Solution `faq` is `rare` (2 of 4). `cta-banner` is `default`.
7. Blocks: `faq` on both stems, since the pages behind the hosted faq topics carry the `question` flag. No `steps` or `table` block: the pages behind "How small business payroll works" carry no `steps` flag, and no section compares options side by side.
8. `borrowed_bans: []` on both stems (no candidates). No `punished_bans` (no punished rows). No custom section ids. No `W/overrides.yaml` exists.

## Handoff Notes

- The pages carry little product detail. Features, pricing tiers, support, integrations, testimonials and year-end forms all wait on business records. Adding records through `admin-add-business-records` and rerunning finalize would let those topics be hosted.
- "Payroll by industry" and "States where payroll is available" are close to backed. A record for hourly pay or multi-state employees would let them in.
