<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-23-buffalo-prep.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - prep/plan-units
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/parse-list.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/content-parsing-tasks.json
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/digests.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/reads.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/route-facts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--ant-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--bed-bug-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--bee-removal-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--flea-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--mosquito-control-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--pest-control.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--rat-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--rodent-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--wasp-exterminator.yaml
  - .spec/workspaces/website/context/architecture/buffalo/unit-specs/manifest.yaml
  - .spec/workspaces/website/context/architecture/buffalo/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe prep: buffalo

## Summary

Route `prep`, subroutine `prep/plan-units`. Every prep script exited 0. 40 scope pages, 10 read units, 20 facts-only pages. The `prep-evidence` gate passed with no findings.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route is prep; objective names the prep phase only."
```

## Deliverables Created

- `E/parse-list.yaml`, `E/content-parsing-tasks.json`
- `E/digests.yaml`, `E/reads.yaml` (checked with `E/counts.yaml` by `check-evidence.ts`)
- `E/route-facts.yaml` (40 pages)
- `E/units/<read>.yaml` (10 unit inputs)
- `context/architecture/buffalo/unit-specs/manifest.yaml` (10 `read-card` rows)
- `context/architecture/buffalo/unit-specs/_batch-assignments.yaml` (2 batches)

`E` = `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/`.

## Script Lines

### build-parse-list.ts (exit 0)

```
OMITTED buffalo-new-york-united-states--mouse-exterminator-near-me position 20 https://ecoservepest.com/services/rodent-control
PARSE_LIST 10 reads, 82 references, 58 pages: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### dataforseo content-parsing (exit 0)

```
answered: 0, reused: 58, spent: 0, cost_state: exact
manifest: manifest-20261123T074358.179-7f50cf02.json
EXIT 0
```

### build-digests.ts (exit 0)

```
THIN buffalo-new-york-united-states--bed-bug-exterminator 2 usable page-1 pages, below 3
DIGESTS 58 pages, 53 usable: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

The `THIN` line is a note for the unit model, not residue.

### check-evidence.ts (exit 0)

```
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/parse-list.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/digests.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/reads.yaml
OK .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
```

### plan-units.ts (exit 0)

```
UNIT buffalo-new-york-united-states--ant-exterminator /ants /ants/buffalo-ny
UNIT buffalo-new-york-united-states--bed-bug-exterminator /bed-bugs /bed-bugs/buffalo-ny
UNIT buffalo-new-york-united-states--bee-removal-near-me /bees /bees/buffalo-ny
UNIT buffalo-new-york-united-states--flea-exterminator /fleas /fleas/buffalo-ny
UNIT buffalo-new-york-united-states--mosquito-control-near-me /mosquitoes /mosquitoes/buffalo-ny
UNIT buffalo-new-york-united-states--mouse-exterminator-near-me /mice /mice/buffalo-ny
UNIT buffalo-new-york-united-states--pest-control / /locations/buffalo-ny
UNIT buffalo-new-york-united-states--rat-exterminator /rats /rats/buffalo-ny
UNIT buffalo-new-york-united-states--rodent-exterminator /rodents /rodents/buffalo-ny
UNIT buffalo-new-york-united-states--wasp-exterminator /wasps /wasps/buffalo-ny
READ_NOTE / buffalo-new-york-united-states--pest-control usable_page1 5
READ_NOTE /ants buffalo-new-york-united-states--ant-exterminator usable_page1 4
READ_NOTE /ants/buffalo-ny buffalo-new-york-united-states--ant-exterminator usable_page1 4
READ_NOTE /bed-bugs buffalo-new-york-united-states--bed-bug-exterminator usable_page1 2
READ_NOTE /bed-bugs/buffalo-ny buffalo-new-york-united-states--bed-bug-exterminator usable_page1 2
READ_NOTE /bees buffalo-new-york-united-states--bee-removal-near-me usable_page1 5
READ_NOTE /bees/buffalo-ny buffalo-new-york-united-states--bee-removal-near-me usable_page1 5
READ_NOTE /fleas buffalo-new-york-united-states--flea-exterminator usable_page1 3
READ_NOTE /fleas/buffalo-ny buffalo-new-york-united-states--flea-exterminator usable_page1 3
READ_NOTE /locations/buffalo-ny buffalo-new-york-united-states--pest-control usable_page1 5
READ_NOTE /mice buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 4
READ_NOTE /mice/buffalo-ny buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 4
READ_NOTE /mosquitoes buffalo-new-york-united-states--mosquito-control-near-me usable_page1 5
READ_NOTE /mosquitoes/buffalo-ny buffalo-new-york-united-states--mosquito-control-near-me usable_page1 5
READ_NOTE /rats buffalo-new-york-united-states--rat-exterminator usable_page1 3
READ_NOTE /rats/buffalo-ny buffalo-new-york-united-states--rat-exterminator usable_page1 3
READ_NOTE /rodents buffalo-new-york-united-states--rodent-exterminator usable_page1 4
READ_NOTE /rodents/buffalo-ny buffalo-new-york-united-states--rodent-exterminator usable_page1 4
READ_NOTE /wasps buffalo-new-york-united-states--wasp-exterminator usable_page1 3
READ_NOTE /wasps/buffalo-ny buffalo-new-york-united-states--wasp-exterminator usable_page1 3
FACTS_ONLY /flies unread
FACTS_ONLY /flies/buffalo-ny unread
FACTS_ONLY /locations/buffalo-ny/alden no_read
FACTS_ONLY /locations/buffalo-ny/amherst no_read
FACTS_ONLY /locations/buffalo-ny/cheektowaga no_read
FACTS_ONLY /locations/buffalo-ny/clarence no_read
FACTS_ONLY /locations/buffalo-ny/depew no_read
FACTS_ONLY /locations/buffalo-ny/east-aurora no_read
FACTS_ONLY /locations/buffalo-ny/eden no_read
FACTS_ONLY /locations/buffalo-ny/hamburg no_read
FACTS_ONLY /locations/buffalo-ny/kaisertown no_read
FACTS_ONLY /locations/buffalo-ny/kenmore no_read
FACTS_ONLY /locations/buffalo-ny/lackawanna no_read
FACTS_ONLY /locations/buffalo-ny/lancaster no_read
FACTS_ONLY /locations/buffalo-ny/north-buffalo no_read
FACTS_ONLY /locations/buffalo-ny/orchard-park no_read
FACTS_ONLY /locations/buffalo-ny/west-seneca no_read
FACTS_ONLY /locations/buffalo-ny/williamsville no_read
FACTS_ONLY /ticks unread
FACTS_ONLY /ticks/buffalo-ny unread
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
ROUTE_FACTS 40 pages, 10 units: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### batch-lane.ts fit (exit 0)

```
batch=1 pages=2 size=33885
batch=2 pages=2 size=30357
```

### check-prep.ts (exit 0)

```
PREP_OK 40 pages
```

### run-verification-gates.ts (exit 0)

```
Gate "prep-evidence" passed
executed: prep-evidence
```

## Decisions

- Ran the fetch step from the repo root with `--max-cost 1.00` from `arch-research-keywords/data/settings.yaml`. All 58 pages were reused at $0.
- Wrote no evidence file by hand.

## Handoff Notes

- Next phase `wireframing`: 10 `read-card` units in 2 batches (8 + 2).
- The bed-bug read has 2 usable page-1 pages (`THIN`). The unit model weighs this in its `call`.
- `/locations/buffalo-ny` has lock `Termite control service` marked not offered. Assembly drops it with a `client_fact` waiver.
- `/flies` and `/ticks` (hub and city) are unread and facts-only. 16 geo pages under `/locations/buffalo-ny/` are facts-only by role.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-23-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--ant-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bed-bug-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bee-removal-near-me
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--flea-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--mosquito-control-near-me
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--mouse-exterminator-near-me
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--pest-control
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml]
  - unit_id: buffalo-new-york-united-states--rat-exterminator
    result: done
    outputs: [/.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml]
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml
local_plans: []
---

# wireframe-cards-r1-b1

Eight read-card units built per patterns/topic-card. Every read got `call.use: sections` because its usable digests showed consistent heading subjects.

The pest-control read carries one topic for each of its two locks: `Termite control service` (not offered) and `Wasp removal service` (offered). No other read in this batch has locks.

The bed bug read has headings about tourism and link lists. They were left out as off-topic.

<!-- cards-2: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-23-wireframe-cards-r1-b2.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--rodent-exterminator
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rodent-exterminator.yaml
  - unit_id: buffalo-new-york-united-states--wasp-exterminator
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--wasp-exterminator.yaml
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rodent-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--wasp-exterminator.yaml
local_plans: []
---

# Batch b2: topic cards

Wrote two cards from their unit inputs per patterns/topic-card.

- rodent-exterminator: call `sections` (usable_page1 4, six digests), 17 topics, no locks.
- wasp-exterminator: call `sections` (usable_page1 3, five digests), 17 topics, no locks.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-23-buffalo-finalize.md -->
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
  - definition/section-skeleton
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home/index.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/alden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/amherst.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/cheektowaga.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/clarence.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/depew.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/east-aurora.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/eden.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/hamburg.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kaisertown.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kenmore.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lackawanna.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lancaster.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/north-buffalo.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/orchard-park.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/west-seneca.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/williamsville.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ants/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bed-bugs/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bees/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/fleas/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/flies/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mice/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mosquitoes/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rats/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rodents/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ticks/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/wasps/buffalo-ny.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ants.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bed-bugs.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bees.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/fleas.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/flies.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mice.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mosquitoes.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rats.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rodents.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ticks.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/wasps.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/home.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-area.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
---

# arch-create-wireframe finalize: buffalo

## Summary

Route `finalize`. Pooled 10 cards (159 topics), counted them, listed borrow candidates (none), wrote 5 sidecars, assembled 5 stem lists, 5 stem briefs and 40 page briefs, and the traceability gate passed. Every script exited 0.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route is finalize; definition/section-skeleton ran inside pool-stems for the read-less service-area stem."
```

## Deliverables Created

- Sidecars: `W/_section-source-map/{home,location,service,service-location,service-area}.yaml`
- Stem lists: `W/wireframes/{home,location,service,service-location,service-area}.md`
- Stem briefs: `W/wireframes/briefs/<stem>.yaml` (5)
- Page briefs: `W/wireframes/briefs/<stem>/<route-key>.yaml` (40)
- Notes: `W/_wireframe-notes.md`

## Script Output

### pool-cards.ts

```
TOPIC_MAP 159 topics from 10 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts

```
COUNTS 159 topics over 10 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### borrow-candidates.ts

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No `BORROW_CANDIDATE` lines. `counts.yaml` marks no topic `punished` or `not_offered`.

### assemble-wireframes.ts

```
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
NEW /
NEW /locations/buffalo-ny
NEW /locations/buffalo-ny/alden
FACTS_ONLY /locations/buffalo-ny/alden no_read
NEW /locations/buffalo-ny/amherst
FACTS_ONLY /locations/buffalo-ny/amherst no_read
NEW /locations/buffalo-ny/cheektowaga
FACTS_ONLY /locations/buffalo-ny/cheektowaga no_read
NEW /locations/buffalo-ny/clarence
FACTS_ONLY /locations/buffalo-ny/clarence no_read
NEW /locations/buffalo-ny/depew
FACTS_ONLY /locations/buffalo-ny/depew no_read
NEW /locations/buffalo-ny/east-aurora
FACTS_ONLY /locations/buffalo-ny/east-aurora no_read
NEW /locations/buffalo-ny/eden
FACTS_ONLY /locations/buffalo-ny/eden no_read
NEW /locations/buffalo-ny/hamburg
FACTS_ONLY /locations/buffalo-ny/hamburg no_read
NEW /locations/buffalo-ny/kaisertown
FACTS_ONLY /locations/buffalo-ny/kaisertown no_read
NEW /locations/buffalo-ny/kenmore
FACTS_ONLY /locations/buffalo-ny/kenmore no_read
NEW /locations/buffalo-ny/lackawanna
FACTS_ONLY /locations/buffalo-ny/lackawanna no_read
NEW /locations/buffalo-ny/lancaster
FACTS_ONLY /locations/buffalo-ny/lancaster no_read
NEW /locations/buffalo-ny/north-buffalo
FACTS_ONLY /locations/buffalo-ny/north-buffalo no_read
NEW /locations/buffalo-ny/orchard-park
FACTS_ONLY /locations/buffalo-ny/orchard-park no_read
NEW /locations/buffalo-ny/west-seneca
FACTS_ONLY /locations/buffalo-ny/west-seneca no_read
NEW /locations/buffalo-ny/williamsville
FACTS_ONLY /locations/buffalo-ny/williamsville no_read
NEW /ants/buffalo-ny
NEW /bed-bugs/buffalo-ny
NEW /bees/buffalo-ny
NEW /fleas/buffalo-ny
NEW /flies/buffalo-ny
FACTS_ONLY /flies/buffalo-ny unread
NEW /mice/buffalo-ny
NEW /mosquitoes/buffalo-ny
NEW /rats/buffalo-ny
NEW /rodents/buffalo-ny
NEW /ticks/buffalo-ny
FACTS_ONLY /ticks/buffalo-ny unread
NEW /wasps/buffalo-ny
NEW /ants
NEW /bed-bugs
NEW /bees
NEW /fleas
NEW /flies
FACTS_ONLY /flies unread
NEW /mice
NEW /mosquitoes
NEW /rats
NEW /rodents
NEW /ticks
FACTS_ONLY /ticks unread
NEW /wasps
ASSEMBLED 5 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```

### verify-section-traceability.ts

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` reports.

## Decisions

- D1 Stems: home, location, service, service-location, service-area, one per route-facts stem. No split stems: every service and city-service page shares one section shape, and each page brief keeps only its own read's topics.
- D2 Service and service-location share 17 sections. service-location adds `local-area` (client fact `locations/<office>/geo-areas.md`) after `service-area-map`.
- D3 All 159 card topics are hosted. No card-topic waivers, because nothing is punished or not offered.
- D4 Locks: `Wasp removal service` is hosted in location `services-grid`. `Termite control service` is not offered and waived with `client_fact`, ref `services/`.
- D5 service-area (16 geo pages, facts-only `no_read`) follows `definition/section-skeleton`: hero, services-grid, local-area, trust-signals, cta-banner, tier `default`.
- D6 location adds `local-area` and uses `location-details` for the office and service-area topic.
- D7 Blocks: `faq` on home, location, service and service-location because the pages cited by their faq topics carry the `question` flag. `table` on the same stems because pages cited by `pricing-plans` carry the `price` flag. No `steps` block: no digest carries the `steps` flag.
- D8 Tiers: a section is `consensus` when its first hosted topic has winners_with above half of usable_page1, else `rare`.
- D9 `borrowed_bans: []` on every sidecar (no candidates). No `punished_bans` (no punished rows).

## Handoff Notes

- Every service and service-location page brief has the same 17 or 18 sections. Sections with no topic for a page's read carry only the resolution brief and `word_ceiling: null`.
- /flies, /ticks and their city pages are facts-only `unread`. Their briefs carry no card topics.
- Custom section ids are listed in `_wireframe-notes.md` under Custom Patterns.

<!-- cards-added-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-23-wireframe-cards-r2-bb-g1-1.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--cockroach-exterminator
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
local_plans:
  - patterns/topic-card
---

# Batch bb-g1-1

One read-card unit written. The read has 9 usable digests and 4 usable page-1 results. Call: `sections`. The card holds 17 topics. The unit has no locks.

<!-- finalize-rerun: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-23-buffalo-finalize-rerun.md -->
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
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/cockroaches.yaml
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml
---

# arch-create-wireframe finalize rerun: buffalo

## Summary

Route `finalize`, rerun after the cockroach read was carded (11 cards, up from 10). Pooled 176 topics, counted them, listed borrow candidates (none), added the 17 cockroach topics and the two cockroach routes to the service and service-location sidecars, reassembled, and the traceability gate passed. Every script exited 0.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route is finalize. Only the cockroach card is new, so only the service and service-location sidecars changed."
```

## Deliverables Created

- Sidecars updated: `W/_section-source-map/service.yaml`, `W/_section-source-map/service-location.yaml`. home, location and service-area sidecars unchanged.
- New page briefs: `W/wireframes/briefs/service/cockroaches.yaml`, `W/wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml`
- Stem lists and stem briefs rewritten by assembly (section lists unchanged).
- Notes: `W/_wireframe-notes.md` updated (route counts, 11 reads, cockroach read notes).

## Script Output

### pool-cards.ts

```
TOPIC_MAP 176 topics from 11 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts

```
COUNTS 176 topics over 11 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### borrow-candidates.ts

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No `BORROW_CANDIDATE` lines. `counts.yaml` marks no topic `punished` or `not_offered`.

### assemble-wireframes.ts

```
LOCK_NOT_OFFERED /locations/buffalo-ny Termite control service
FACTS_ONLY /locations/buffalo-ny/alden no_read
FACTS_ONLY /locations/buffalo-ny/amherst no_read
FACTS_ONLY /locations/buffalo-ny/cheektowaga no_read
FACTS_ONLY /locations/buffalo-ny/clarence no_read
FACTS_ONLY /locations/buffalo-ny/depew no_read
FACTS_ONLY /locations/buffalo-ny/east-aurora no_read
FACTS_ONLY /locations/buffalo-ny/eden no_read
FACTS_ONLY /locations/buffalo-ny/hamburg no_read
FACTS_ONLY /locations/buffalo-ny/kaisertown no_read
FACTS_ONLY /locations/buffalo-ny/kenmore no_read
FACTS_ONLY /locations/buffalo-ny/lackawanna no_read
FACTS_ONLY /locations/buffalo-ny/lancaster no_read
FACTS_ONLY /locations/buffalo-ny/north-buffalo no_read
FACTS_ONLY /locations/buffalo-ny/orchard-park no_read
FACTS_ONLY /locations/buffalo-ny/west-seneca no_read
FACTS_ONLY /locations/buffalo-ny/williamsville no_read
NEW /cockroaches/buffalo-ny
FACTS_ONLY /flies/buffalo-ny unread
FACTS_ONLY /ticks/buffalo-ny unread
NEW /cockroaches
FACTS_ONLY /flies unread
FACTS_ONLY /ticks unread
ASSEMBLED 5 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```

### verify-section-traceability.ts

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` reports.

## Decisions

- D1 Stems unchanged: home, location, service, service-location, service-area. `/cockroaches` joins service and `/cockroaches/buffalo-ny` joins service-location. No split stem: the cockroach topics fit the existing 17-section shape.
- D2 Cockroach topic hosting (same in both sidecars): `Cockroach control service in Buffalo` in hero, `Cockroach species and health risks` in pest-identification, `Signs of a cockroach problem` in signs-and-risks, `Local climate and pest conditions` in local-conditions, `Cockroach treatment process` and `Preparing your home for treatment` in process-steps, `Pet-friendly treatment` in treatment-safety, `How cockroaches get into Buffalo homes` in pest-prevention, `DIY cockroach products` in service-benefits, `Commercial cockroach control` in property-types, `Pest protection plans` in pricing-plans, `Why choose a local exterminator` in trust-signals, `Service area and office location` in service-area-map, `Cockroach control FAQ` in faq, `Contact and booking` in cta-banner. `Satisfaction guarantee` (pricing-plans) and `Other pests treated` (services-grid) were already hosted under the same text.
- D3 No waivers added. Nothing is punished or not offered.
- D4 Blocks unchanged (`table`, `faq`). The cockroach pages carry `question` and `price` flags and no `steps` flag.
- D5 `borrowed_bans: []` stays on every sidecar. No `punished_bans`.

## Handoff Notes

- Assembly printed NEW only for the two cockroach routes. No existing page brief changed.
- /flies, /ticks and their city pages remain facts-only `unread`.
