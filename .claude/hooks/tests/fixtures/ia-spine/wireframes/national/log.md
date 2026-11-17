<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-17-national-prep.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/content-parsing-tasks.json
  - .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/route-facts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/national/units/united-states--payroll-services-for-small-business.yaml
  - .spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml
  - .spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml
local_plans:
  - prep/plan-units
---

# arch-create-wireframe prep (national)

## Summary

Prep ran on route `prep` for the national B2B scope (libraries: `section-patterns.md` + `national-section-patterns.md`). Every prep script exited 0 except the content-parsing fetch, which exited 1 on an HTTP 401. Per `prep/plan-units`, the evidence scripts ran anyway and decided usability. One read is one unit, shared by two pages.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route is prep."
```

## Script Lines

Step 1, parse list:

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Step 1, fetch (cost and exit):

```
dataforseo account-wide failure: http 401; https://quickbooks.intuit.com/payroll/: http 401
error: script "integration" exited with code 1
cost: spent $0 (manifest-20261117T112826.785-23897362.json totals.spent 0, cost_state exact)
```

Ten of the eleven pages already had saved answers from the earlier run (manifest-20261117T071210.866-0cb804ff.json). They were reused at $0 or skipped after the 401, with their saved files still on disk. Only `quickbooks.intuit.com/payroll/` had no saved answer. It failed the earlier run with vendor error 50402 (timeout) and got the 401 this run.

Step 1, digests and evidence check:

```
DIGESTS 11 pages, 8 usable: .spec/workspaces/website/deliverables/architecture/evidence/national
OK .spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
```

No `THIN` line was printed. `reads.yaml`: usable_page1 4, usable_page2 4, thin false.

Step 2, plan units:

```
UNIT united-states--payroll-services-for-small-business / /solutions/payroll-processing
READ_NOTE / united-states--payroll-services-for-small-business usable_page1 4
READ_NOTE /solutions/payroll-processing united-states--payroll-services-for-small-business usable_page1 4
ROUTE_FACTS 2 pages, 1 units: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `FACTS_ONLY` or `LOCK_NOT_OFFERED` lines.

Step 3, batch fit:

```
batch=1 pages=1 size=26209
```

Step 4, gates (`run-verification-gates.ts --handoff`):

```
[tamdoma][INFO][verification-gate-pass] Gate "prep-evidence" passed gateId=prep-evidence skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt db9c54cf-6687-4422-bdda-eb903c5e258c/1794914862693; executed: prep-evidence
```

No `DISCLOSURE_TEXT_MISSING` and no `OVERRIDE_STALE`.

## Deliverables Created

- `E/parse-list.yaml`, `E/content-parsing-tasks.json`, `E/digests.yaml`, `E/reads.yaml`
- `E/route-facts.yaml`: `/` (HOME, stem `home`) and `/solutions/payroll-processing` (SOLUTION, stem `solution`, service `payroll-processing`, one disclosure)
- `E/units/united-states--payroll-services-for-small-business.yaml`
- `context/architecture/national/unit-specs/manifest.yaml` and `_batch-assignments.yaml`: one `read-card` unit in batch 1

## Decisions

- Scripts got project-relative paths because they read plain filesystem paths. The handoff's `/.spec/...` form gave ENOENT.
- The fetch exit code decided nothing. `build-digests.ts` and `check-evidence.ts` exited 0.

## Handoff Notes

- The DataForSEO credentials return HTTP 401. A rerun cannot fetch `quickbooks.intuit.com/payroll/` until they are fixed. That page is one of the 3 unusable pages.
- `E/counts.yaml` and `E/topic-map.yaml` are from the earlier run. Finalize rewrites them.
- The `wireframing` phase has one `read-card` unit for read `united-states--payroll-services-for-small-business`, used by `/` and `/solutions/payroll-processing`.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-17-wireframe-cards-r1-b1.md -->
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

# wireframe-cards-r1-b1

Wrote one topic card for read `united-states--payroll-services-for-small-business` (8 usable digests, usable_page1 4). Call: `sections`, 18 topics. The unit has no locks.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-17-national-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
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
local_plans:
  - finalize/pool-stems
  - finalize/section-traceability
  - finalize/wireframe-merge
---

# arch-create-wireframe finalize (national)

## Summary

Finalize ran on route `finalize` for the national B2B scope (libraries: `section-patterns.md` + `national-section-patterns.md`). One card (read `united-states--payroll-services-for-small-business`, call `sections`, 18 topics, no locks) feeds two stems: `home` (`/`) and `solution` (`/solutions/payroll-processing`). Every script exited 0 and the traceability gate passed.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route is finalize."
```

## Script Lines

`finalize/pool-stems` Step 1:

```
TOPIC_MAP 18 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
COUNTS 18 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/national
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `BORROW_CANDIDATE` lines. No page is `captcha_skipped` or `unread`, and no topic is `punished`.

`finalize/pool-stems` Step 3 (`assemble-wireframes.ts`):

```
NEW /
NEW /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

Rerun after hosting the solution page's disclosure in its `faq` section:

```
CHANGED /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

No `LOCK_NOT_OFFERED`, `FACTS_ONLY` or `BORROWED_BAN` lines.

`finalize/section-traceability`:

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS on both runs (before and after the disclosure rerun). No `TRUST_FACT_GAP` reports.

Run gates (`run-verification-gates.ts --handoff`):

```
[tamdoma][INFO][verification-gate-pass] Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 5d146d75-1334-4aa7-b843-fbfa7114873a/1794915070295; executed: section-traceability
```

## Deliverables Created

- `E/topic-map.yaml` and `E/counts.yaml`, rewritten from the card (the earlier hand-written versions are replaced).
- Sidecars `W/_section-source-map/home.yaml` and `W/_section-source-map/solution.yaml`.
- Stem lists `W/wireframes/home.md` (hero, feature-grid, process-steps, who-its-for, trust-signals, pricing-overview, faq, demo-cta) and `W/wireframes/solution.md` (hero, feature-grid, integration-grid, process-steps, who-its-for, pricing-overview, trust-signals, faq, demo-cta).
- Stem briefs `W/wireframes/briefs/home.yaml`, `W/wireframes/briefs/solution.yaml`.
- Page briefs `W/wireframes/briefs/home/index.yaml`, `W/wireframes/briefs/solution/solutions/payroll-processing.yaml`.
- `W/_wireframe-notes.md`.

## Decisions

- Consensus means `winners_with` of at least 3 of 4 usable page-1 results. Sections led by topics at 2 or fewer are `rare`.
- Both stems use the same read, so each hosts or waives all 18 topics. `home` is the overview. It hosts the core capabilities in one `feature-grid` and leaves reporting and industry pay rules to the solution page. `solution` adds `integration-grid` and hosts reporting and industry pay rules.
- Waived on both stems: `Plan options compared` (no plan tiers in the records), `Benefits and HR add-ons` (not an offered solution), `Time tracking` (0 winners, not offered), `Resources and guides` (no resource pages in the site plan).
- Custom ids `who-its-for` and `pricing-overview`. No library id fits. `pricing-tiers` implies tiers that the records do not hold.
- Blocks: `steps` (setup topic cites a `steps`-flagged page) and `faq` (FAQ topic cites `question`-flagged pages) on both stems. `table` on `solution` only, where the pricing section sets included against extra costs on `price`-flagged pages.
- The `/solutions/payroll-processing` disclosure text is listed in the solution `faq` topics, so assembly writes it into the page brief as a `client_fact` topic (`facts/trust.yaml#disclosures`). `home` has no disclosure in route facts.
- No `W/overrides.yaml` exists. `borrowed_bans: []` on both sidecars.
- Scripts got project-relative paths, because the handoff's `/.spec/...` form is project-root-relative.

## Handoff Notes

- Page briefs take each section's `resolution_brief` from the first hosted card topic (`assemble-wireframes.ts:142`). Stem briefs take the sidecar text. The two differ on every card-backed section.
- `word_ceiling` is null on every stem-brief section and set on the page-brief sections, per the assembly script.
