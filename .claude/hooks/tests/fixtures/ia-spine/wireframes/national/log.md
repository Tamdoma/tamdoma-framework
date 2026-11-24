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
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/manifest-20261124T123039.089-f20d7568.json
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/route-facts.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/units/united-states--payroll-services-for-small-business.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe: national prep (2026-11-24)

## Summary

Route `prep`, scope NATIONAL (B2B). Ran `prep/plan-units`: built the evidence, wrote route facts, one unit input, the manifest and batch assignments, checked batch fit and ran the prep gate. Every prep file was written. coverage: complete.

## Script Lines

### Step 1: Build The Evidence

`build-parse-list.ts` (exit 0):

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Fetch, `bun run integration dataforseo content-parsing --max-cost 1.00` (exit 1):

```
dataforseo account-wide failure: http 401; https://quickbooks.intuit.com/payroll/: http 401
error: script "integration" exited with code 1
```

Cost: the runner printed no separate cost line. Fetch manifest `manifest-20261124T123039.089-f20d7568.json` totals: spent $0, highest single cost $0, cost_state exact. Tasks: 4 reused (adp, paychex, gusto, squareup), 1 failed with http 401 (quickbooks.intuit.com/payroll/), 6 skipped after the account-wide failure (paylocity, surepayroll, chase, patriotsoftware, bankofamerica, onpay).

`build-digests.ts` (exit 0):

```
DIGESTS 11 pages, 8 usable: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `THIN` line was printed.

`check-evidence.ts` (exit 0):

```
OK .spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
```

### Step 2: Plan The Units

`plan-units.ts` (exit 0):

```
UNIT united-states--payroll-services-for-small-business / /solutions/payroll-processing
READ_NOTE / united-states--payroll-services-for-small-business usable_page1 4
READ_NOTE /solutions/payroll-processing united-states--payroll-services-for-small-business usable_page1 4
ROUTE_FACTS 2 pages, 1 units: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `FACTS_ONLY` or `LOCK_NOT_OFFERED` lines were printed.

### Step 3: Check Batch Fit

`batch-lane.ts fit ... arch-template-build-batch` (exit 0):

```
batch=1 pages=2 size=30368
```

### Step 4: The Prep Gate

`check-prep.ts` (exit 0):

```
PREP_OK 2 pages
```

`run-verification-gates.ts --handoff` (exit 0): gate `prep-evidence` passed and was recorded for attempt `5d3bd24f-3f4e-4dae-979f-6ed8284c19ab/1795523415172`. The rerun reported the set recorded with nothing left to execute.

## Deliverables Created

- `E/route-facts.yaml`: 2 pages. `/` (HOME, stem `home`) and `/solutions/payroll-processing` (SOLUTION, stem `solution`, service `payroll-processing`, one disclosure). Both use read `united-states--payroll-services-for-small-business`.
- `E/units/united-states--payroll-services-for-small-business.yaml`: the one unit, usable_page1 4, shared by both pages.
- `context/architecture/national/unit-specs/manifest.yaml` and `_batch-assignments.yaml`: one `read-card` unit in batch 1.

## Decisions

- Chosen plan: `prep/plan-units`, the handoff route `prep`.
- Paths from the handoff (leading `/` = project root) were passed to the scripts relative to the project root.
- The fetch exited 1, so per the subroutine both evidence scripts ran anyway. Both exited 0, so prep continued.

## Handoff Notes

- The DataForSEO credentials returned http 401. The current digests rely on saved responses, with 8 of 11 pages usable. A rerun with valid credentials could fetch the failed and skipped pages that have no saved response.
- `READ_NOTE` usable_page1 4 is a note for the topic-card unit model, not residue.
- Next phase: `wireframing`, one `read-card` unit.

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

# wireframe-cards-r1-b1

One read-card unit. The card uses `call.use: sections` because 8 usable digests (4 usable on page 1) share clear subjects. It has 33 topics and no lock topics, because the unit has no locks. Business-fact subjects such as pricing, contract terms, offers, partner delivery, plan tiers, state coverage and add-on tools are their own topics.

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

# arch-create-wireframe: national finalize (2026-11-24)

## Summary

Route `finalize`, scope NATIONAL (B2B). Ran `finalize/pool-stems`, `finalize/section-traceability` and `finalize/wireframe-merge` in order. Two stems (`home`, `solution`), one route each, both built from the one read `united-states--payroll-services-for-small-business` (`call.use: sections`). The traceability gate passed.

## Script Lines

### pool-stems Step 1

`pool-cards.ts` (exit 0):

```
TOPIC_MAP 33 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
```

`count-topics.ts --route national` (exit 0):

```
COUNTS 33 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/national
```

`borrow-candidates.ts` (exit 0). No `BORROW_CANDIDATE` lines:

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/national
```

### pool-stems Step 3

`assemble-wireframes.ts` (exit 0):

```
NEW /
NEW /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

No `LOCK_NOT_OFFERED`, `FACTS_ONLY`, `BORROWED_BAN` or `PUNISHED_BAN` lines were printed.

### section-traceability

`verify-section-traceability.ts --json` (exit 0):

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` report lines.

### Run gates

`run-verification-gates.ts --handoff` (exit 0): gate `section-traceability` passed and was recorded for attempt `736f068e-bd00-48d7-8e48-cb9b73349610/1795523628357`. The rerun reported the set recorded with nothing left to execute.

## Deliverables Created

- Sidecars `W/_section-source-map/home.yaml` and `solution.yaml`.
- Stem lists `W/wireframes/home.md` (hero, services-grid, industries-served, service-area-map, trust-signals, faq, cta-banner) and `W/wireframes/solution.md` (hero, service-area-map, industries-served, credentials, faq, cta-banner).
- Stem briefs `W/wireframes/briefs/home.yaml`, `solution.yaml`. Page briefs `briefs/home/index.yaml`, `briefs/solution/solutions/payroll-processing.yaml`.
- `W/_wireframe-notes.md` with 54 omission waivers (28 home, 26 solution).

## Decisions

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize lists these three subroutines in order."
```

- Stems: one sidecar per route-facts stem, no split stems. Both pages share one read, so each sidecar hosts or waives all 33 card topics.
- Hosted claim topics and the records behind them:
  - `Small business payroll services overview`: `business/info.md` (payroll and HR software for small employers, NY/NJ/PA) and `solutions/payroll-processing.md` (weekly, biweekly, monthly runs with direct deposit).
  - `Payroll coverage across states`: `business/info.md` (service area NY, NJ, PA) and `solutions/payroll-tax-filing.md` (state filings for those three states).
  - `Payroll built for specific industries`: `industries/overview.md` (restaurants, construction contractors) and `industries/restaurants.md` (tip reporting, shift-based pay).
- Hosted neutral topics (no claim about the business): `Whether to use a payroll service or do it yourself`, `Choosing the best payroll service` (both stems), `How to do payroll for a small business`, `How much payroll services cost` (solution only). Any own-price statement in the solution faq rests on `facts/trust.yaml#pricing_stance`.
- Waived claim topics: 26 per stem, each naming the missing record or the unbacked sub-point. This includes four consensus topics with record gaps in sub-points: `Payroll tax filing and compliance` (ACA/HIPAA/ERISA and local filings), `Getting started and setup` (setup timeline, demo), `Payroll that scales as the business grows` (seasonal staff, HR add-ons) and `Small business payroll FAQs` (paying contractors).
- Home also waives `How much payroll services cost` and `How to do payroll for a small business` as a poor fit for the homepage. The solution faq hosts them.
- Record-backed `client_fact` sections: home `services-grid` (`solutions/categories.md`) and `trust-signals` (`facts/trust.yaml#guarantees`), solution `credentials` (`facts/trust.yaml#licences`). These carry the backed tax facts after the tax topic was waived.
- Solution disclosure text is hosted in the solution `faq` and lands with source `facts/trust.yaml#disclosures`.
- `industries-served` is a custom id on both stems. No library id fits.
- `blocks: [faq]` on both stems. The faq topics cite pages flagged `question`.
- `borrowed_bans: []` on both stems (no candidates). No `punished_bans`: no counts row is `punished`. No locks. No `W/overrides.yaml`.

## Handoff Notes

- Every counts row is `inconclusive: true` with no `punished` or `not_offered` mark.
- Rerunning the read's topic-card unit with claims split into their own topics would regain the neutral points of the four whole-waived consensus topics (tax filing basics, setup steps, adding employees, pay schedules and direct deposit).
- Adding business records for features the competitors lead with (self-service, support, integrations, setup time) would let finalize host those topics.
