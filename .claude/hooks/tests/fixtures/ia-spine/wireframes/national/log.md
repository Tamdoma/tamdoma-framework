<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-17-national-prep.md -->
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
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/manifest-20261117T131444.827-aec05ae2.json
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/route-facts.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/national/units/united-states--payroll-services-for-small-business.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/manifest.yaml
  - /.spec/workspaces/website/context/architecture/national/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe prep (national)

## Summary

Route `prep` ran `prep/plan-units` in order. Every script exited 0 except the content-parsing fetch, which exited 1 on an account-wide HTTP 401. The evidence scripts ran anyway as the subroutine requires and accepted all 11 parse-list pages from saved answers. Prep wrote route facts for 2 pages, 1 unit input, the manifest and the batch assignments. The `prep-evidence` gate passed.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route is prep; objective names prep work only."
```

## Script Lines

Step 1, parse list:

```
PARSE_LIST 1 reads, 11 references, 11 pages: .spec/workspaces/website/deliverables/architecture/evidence/national
```

Step 1, fetch (`bun run integration dataforseo content-parsing ... --max-cost 1.00`):

```
dataforseo account-wide failure: http 401; https://quickbooks.intuit.com/payroll/: http 401
error: script "integration" exited with code 1
```

- Cost: the runner printed no cost line. Run manifest `manifest-20261117T131444.827-aec05ae2.json` totals: spent $0, cost_state exact.
- Exit: 1. Tasks: 4 reused, 1 failed (http 401, quickbooks.intuit.com/payroll/), 6 skipped after the account-wide failure.

Step 1, evidence scripts:

```
DIGESTS 11 pages, 8 usable: .spec/workspaces/website/deliverables/architecture/evidence/national
OK .spec/workspaces/website/deliverables/architecture/evidence/national/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/national/counts.yaml
```

THIN notes: none printed.

Step 2, plan units:

```
UNIT united-states--payroll-services-for-small-business / /solutions/payroll-processing
READ_NOTE / united-states--payroll-services-for-small-business usable_page1 4
READ_NOTE /solutions/payroll-processing united-states--payroll-services-for-small-business usable_page1 4
ROUTE_FACTS 2 pages, 1 units: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `FACTS_ONLY` or `LOCK_NOT_OFFERED` lines were printed.

Step 3, batch fit:

```
batch=1 pages=1 size=26209
```

Step 4, prep gate (`check-prep.ts`):

```
PREP_OK 2 pages
```

Gates (`run-verification-gates.ts --handoff`): `prep-evidence` passed. Executed set: `prep-evidence`, the only gate on route `prep`.

## Deliverables Created

- `E/route-facts.yaml`: `/` (home, stem `home`) and `/solutions/payroll-processing` (SOLUTION, stem `solution`, service `payroll-processing`, one disclosure), both on read `united-states--payroll-services-for-small-business`.
- `E/units/united-states--payroll-services-for-small-business.yaml`: usable_page1 4, routes `/` and `/solutions/payroll-processing`.
- `<specs>/manifest.yaml` and `<specs>/_batch-assignments.yaml`: 1 `read-card` unit in batch 1.

`E` = `/.spec/workspaces/website/deliverables/architecture/evidence/national/`. `<specs>` = `/.spec/workspaces/website/context/architecture/national/unit-specs/`.

## Decisions

- Scripts got project-relative paths. The handoff's leading-slash paths resolved to the filesystem root and failed with ENOENT on the first `build-parse-list.ts` attempt.
- The fetch exit code decided nothing, per the subroutine. `build-digests.ts` exited 0, so every parse-list page had a saved response or a recorded failure.

## Handoff Notes

- The DataForSEO credentials return HTTP 401 account-wide. This run used no new fetches. Any later prep that needs new pages will fail until the credentials are fixed.
- The `wireframing` batch phase has 1 unit: `united-states--payroll-services-for-small-business` (usable_page1 4).

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-17-wireframe-cards-r1-b1.md -->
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
local_plans:
  - patterns/topic-card
---

# wireframe-cards-r1-b1

Batch b1 wrote one topic card. Read `united-states--payroll-services-for-small-business` has the call `sections`. It has 8 usable digests (4 usable on page 1) and 19 subject topics. The unit has no locks.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-17-national-finalize.md -->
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

# arch-create-wireframe finalize (national)

## Summary

Route `finalize` ran `finalize/pool-stems`, `finalize/section-traceability` and `finalize/wireframe-merge` in order. Every script exited 0. Two stems (`home`, `solution`) share the one read `united-states--payroll-services-for-small-business` (call `sections`, 19 topics). The traceability gate passed.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route is finalize."
```

## Script Lines

Step 1, pool and count:

```
TOPIC_MAP 19 topics from 1 cards: .spec/workspaces/website/deliverables/architecture/evidence/national/topic-map.yaml
COUNTS 19 topics over 1 reads: .spec/workspaces/website/deliverables/architecture/evidence/national
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/national
```

No `BORROW_CANDIDATE` lines were printed. No page is `captcha_skipped` or `unread`, and no topic is `punished`.

Step 3, assemble:

```
NEW /
NEW /solutions/payroll-processing
ASSEMBLED 2 stems: .spec/workspaces/website/deliverables/architecture/wireframes/national/wireframes
```

No `CHANGED`, `LOCK_NOT_OFFERED`, `FACTS_ONLY` or `BORROWED_BAN` lines were printed.

Traceability gate (`verify-section-traceability.ts --json`):

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. Reports: none.

Gates (`run-verification-gates.ts --handoff`): `section-traceability` passed. Executed set: `section-traceability`, the only gate on route `finalize`.

## Deliverables Created

- Sidecars `W/_section-source-map/home.yaml` and `W/_section-source-map/solution.yaml`.
- Stem lists `W/wireframes/home.md` (hero, feature-grid, process-steps, integration-grid, pricing-tiers, case-study-cards, resource-listing, faq, demo-cta) and `W/wireframes/solution.md` (hero, feature-grid, integration-grid, process-steps, pricing-tiers, case-study-cards, faq, demo-cta).
- Stem briefs `W/wireframes/briefs/home.yaml`, `W/wireframes/briefs/solution.yaml`.
- Page briefs `W/wireframes/briefs/home/index.yaml`, `W/wireframes/briefs/solution/solutions/payroll-processing.yaml`.
- `W/_wireframe-notes.md` with 7 omission waivers.

`W` = `/.spec/workspaces/website/deliverables/architecture/wireframes/national/`.

## Decisions

- Tier per section follows the first hosted topic's `winners_with` against `usable_page1` 4: 3 or more is `consensus`, else `rare` (pricing-tiers, case-study-cards, resource-listing).
- Both stems waive `Industry-specific payroll` and `Payroll technology partner`: 0 of 4 winning pages hold them.
- Home waives `Choosing a payroll provider` and `Solo and micro businesses` (1 of 4 each). The solution page hosts them in faq and pricing-tiers.
- Solution waives `Payroll guides and resources` (1 of 4). Home hosts it in resource-listing.
- The solution disclosure is hosted in its faq section and lands as a `client_fact` required topic (`facts/trust.yaml#disclosures`).
- Blocks on both stems: `steps` (setup topic cites a `steps`-flagged page), `table` (pricing topic cites `price`-flagged pages), `faq` (do-I-need topic cites `question`-flagged pages).
- `demo-cta` is a `default`-tier closing section on both stems.
- The prior `topic-map.yaml` and `counts.yaml` were hand-written stand-ins with 3 topics. `pool-cards.ts` and `count-topics.ts` replaced them from the card.
- `borrowed_bans: []` on both sidecars because no candidate lines exist. No `overrides.yaml` exists.

## Handoff Notes

- No locks exist on either page.
- Word ceilings are computed by assembly. Facts-only and default sections carry `null`.
