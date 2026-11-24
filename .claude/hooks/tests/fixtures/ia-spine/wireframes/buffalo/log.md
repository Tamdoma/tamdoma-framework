<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-prep.md -->
---
skill: arch-create-wireframe
result: DONE
coverage: complete
units: []
local_plans:
  - prep/plan-units
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/parse-list.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/content-parsing-tasks.json
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/digests.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/reads.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/route-facts.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--ant-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--bed-bug-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--bee-removal-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--flea-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--mosquito-control-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--pest-control.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--rat-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--rodent-exterminator.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/units/buffalo-new-york-united-states--wasp-exterminator.yaml
  - /.spec/workspaces/website/context/architecture/buffalo/unit-specs/manifest.yaml
  - /.spec/workspaces/website/context/architecture/buffalo/unit-specs/_batch-assignments.yaml
---

# arch-create-wireframe prep: buffalo

## Summary

Route `prep`, scope LOCAL (PLB). Evidence built from 10 reads and 58 parsed pages (53 usable). Route facts cover 40 pages. 10 `read-card` units planned in 2 batches. Prep gate passed with no findings.

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route prep maps to the prep subroutine."
```

## Deliverables Created

- `E/parse-list.yaml`, `E/content-parsing-tasks.json`, `E/digests.yaml`, `E/reads.yaml`, `E/counts.yaml`
- `E/route-facts.yaml` (40 pages)
- `E/units/<read>.yaml` (10 files)
- `/.spec/workspaces/website/context/architecture/buffalo/unit-specs/manifest.yaml` (10 rows)
- `/.spec/workspaces/website/context/architecture/buffalo/unit-specs/_batch-assignments.yaml` (2 batches)

## Script Lines

### build-parse-list.ts (exit 0)

```
OMITTED buffalo-new-york-united-states--mouse-exterminator-near-me position 20 https://ecoservepest.com/services/rodent-control
PARSE_LIST 10 reads, 82 references, 58 pages: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### dataforseo content-parsing

```
cost: answered 0, reused 58, spent 0, cost_state exact
exit: 0
```

### build-digests.ts (exit 0)

```
THIN buffalo-new-york-united-states--bed-bug-exterminator 2 usable page-1 pages, below 3
DIGESTS 58 pages, 53 usable: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

The `THIN` line is a note for the unit model.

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
batch=1 pages=2 size=34473
batch=2 pages=2 size=30945
```

### check-prep.ts (exit 0)

```
PREP_OK 40 pages
```

### run-verification-gates.ts

```
Gate "prep-evidence" passed
executed: prep-evidence
```

A second run executed no further gates.

## Decisions

- Handoff paths with a leading `/` were resolved against the project root, per the skill's path rule.
- The fetch ran twice. Both runs reused all 58 saved answers at $0.

## Handoff Notes

- Next phase `wireframing`: dispatch `arch-template-build-batch` over the 2 batches in `_batch-assignments.yaml`, one `read-card` unit per read.
- The bed-bug read has 2 usable page-1 pages (`THIN`). The unit model weighs this in its `call`.
- `/flies` and `/ticks` (and their `/buffalo-ny` pages) are `unread`. The 16 geo pages are `no_read`. All are facts-only and never units.
- `Termite control service` is not offered on `/locations/buffalo-ny`. Assembly will drop it with `reason: not_offered`.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--ant-exterminator
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml"]
  - unit_id: buffalo-new-york-united-states--bed-bug-exterminator
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml"]
  - unit_id: buffalo-new-york-united-states--bee-removal-near-me
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml"]
  - unit_id: buffalo-new-york-united-states--flea-exterminator
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml"]
  - unit_id: buffalo-new-york-united-states--mosquito-control-near-me
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml"]
  - unit_id: buffalo-new-york-united-states--mouse-exterminator-near-me
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml"]
  - unit_id: buffalo-new-york-united-states--pest-control
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml"]
  - unit_id: buffalo-new-york-united-states--rat-exterminator
    result: done
    outputs: [".spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml"]
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml
---

# Wireframe cards batch b1

Eight read-card units ran in create mode. Every card uses `call.use: sections`, because each read's digests showed consistent subjects. The bed bug read has only two usable page-1 results, and its rationale records that. The pest-control card holds one topic per lock, `Termite control service` and `Wasp removal service`. The other seven reads have no locks. Business-fact subjects such as guarantees, ownership, years in business, free estimates, discounts, hours and treatment types are separate topics with neutral resolution briefs. Navigation-only headings were not cited, for example account links, career ads and a links block.

<!-- cards-2: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b2.md -->
---
skill: arch-template-build-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--rodent-exterminator
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rodent-exterminator.yaml
  - unit_id: buffalo-new-york-united-states--wasp-exterminator
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--wasp-exterminator.yaml
inventory:
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rodent-exterminator.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--wasp-exterminator.yaml
local_plans:
  - patterns/topic-card
---

# Batch b2 topic cards

Both units created with `call.use: sections`. Neither read has locks.

- Rodent read: 22 topics from 6 digests (usable page-1 4). Business-fact subjects (inspection first, emergency removal, free estimates, licensing, guarantee, local team, property types) are separate topics.
- Wasp read: 21 topics from 5 digests (usable page-1 3). One digest is a general pest page, and its off-topic headings sit in separate topics (other pests, protection plans, other commercial sectors) so finalize can drop them.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
  - finalize/section-traceability
  - finalize/wireframe-merge
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/home.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-area.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home/index.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/alden.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/amherst.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/cheektowaga.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/clarence.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/depew.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/east-aurora.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/eden.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/hamburg.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kaisertown.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kenmore.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lackawanna.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lancaster.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/north-buffalo.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/orchard-park.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/west-seneca.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/williamsville.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ants/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bed-bugs/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bees/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/fleas/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/flies/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mice/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mosquitoes/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rats/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rodents/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ticks/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/wasps/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ants.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bed-bugs.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bees.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/fleas.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/flies.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mice.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mosquitoes.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rats.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rodents.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ticks.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/wasps.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/home.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/location.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-area.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
---

# arch-create-wireframe finalize: buffalo

## Summary

Route `finalize`, scope LOCAL (PLB), script route `local`. Pooled 10 cards (218 topics), counted them, and found 0 borrow candidates and 0 punished topics. Wrote 5 sidecars (home, location, service, service-location, service-area) covering all 40 route-facts routes. Assembly wrote 5 stem lists, 5 stem briefs and 40 page briefs. The traceability gate passed with no reports. `_wireframe-notes.md` written once.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize maps to the three ordered finalize subroutines."
```

## Deliverables Created

- `E/topic-map.yaml`, `E/counts.yaml`
- `W/_section-source-map/{home,location,service,service-location,service-area}.yaml`
- `W/wireframes/<stem>.md` (5) and `W/wireframes/briefs/<stem>.yaml` (5)
- `W/wireframes/briefs/<stem>/<route-key>.yaml` (40)
- `W/_wireframe-notes.md`

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 218 topics from 10 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts (exit 0)

```
COUNTS 218 topics over 10 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No `BORROW_CANDIDATE` lines. Every sidecar has `borrowed_bans: []`.

### assemble-wireframes.ts, run 1 (exit 0)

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

### assemble-wireframes.ts, run 2 after a cta-banner brief fix in the service and service-location sidecars (exit 0)

The first wording pointed hub pages, which have no office, at `locations/<office>/info.md`. It now says `locations/*/info.md`, with the page's own office on a city page.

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
CHANGED /ants/buffalo-ny
CHANGED /bed-bugs/buffalo-ny
CHANGED /bees/buffalo-ny
CHANGED /fleas/buffalo-ny
CHANGED /flies/buffalo-ny
FACTS_ONLY /flies/buffalo-ny unread
CHANGED /mice/buffalo-ny
CHANGED /mosquitoes/buffalo-ny
CHANGED /rats/buffalo-ny
CHANGED /rodents/buffalo-ny
CHANGED /ticks/buffalo-ny
FACTS_ONLY /ticks/buffalo-ny unread
CHANGED /wasps/buffalo-ny
CHANGED /ants
CHANGED /bed-bugs
CHANGED /bees
CHANGED /fleas
CHANGED /flies
FACTS_ONLY /flies unread
CHANGED /mice
CHANGED /mosquitoes
CHANGED /rats
CHANGED /rodents
CHANGED /ticks
FACTS_ONLY /ticks unread
CHANGED /wasps
ASSEMBLED 5 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```

### assemble-wireframes.ts, run 3 idempotence check (exit 0)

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
FACTS_ONLY /flies/buffalo-ny unread
FACTS_ONLY /ticks/buffalo-ny unread
FACTS_ONLY /flies unread
FACTS_ONLY /ticks unread
ASSEMBLED 5 stems: .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes
```

No `CHANGED` or `NEW` lines: the briefs on disk match the sidecars.

### verify-section-traceability.ts --json (exit 0, run after assembly runs 1 and 2)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

`traceability_status: PASS`. No `TRUST_FACT_GAP` reports: `facts/trust.yaml` holds licences, insurance, guarantees and pricing_stance.

### run-verification-gates.ts

```
Gate "section-traceability" passed
executed: section-traceability
```

Two more runs recorded the same attempt and executed no further gates.

## Decisions

Stems and shape:

- 5 stems from route facts, no split stems. The service and service-location stems share one section shape. Per-page briefs keep only each page's own card topics, so one shape fits all 9 pests.
- The service hub pages (`/ants` etc.) have no office. They waive the 9 "service area around Buffalo" topics and "Local Buffalo area content". The Buffalo city pages host them in `local-area` from `locations/<office>/geo-areas.md`.
- The location page `/locations/buffalo-ny` waives two general advice topics ("Why store-bought treatments can backfire", "Pest prevention advice") that the home page hosts. Both pages use the same pest-control read, and this keeps the office page from repeating the home page.
- "Tick control and prevention" is waived on mosquito pages because `/ticks` and `/ticks/buffalo-ny` exist.
- service-area (16 geo pages, no read) follows `definition/section-skeleton`: every section is tier `default` except `local-area` (client fact).
- Blocks: `faq` on home, location, service and service-location, because the pages behind their FAQ topics carry the `question` flag (13 of 15 pages). `table` on service and service-location because 3 of the 4 pages behind `pricing-factors` carry the `price` flag. No `steps` block: no digest page carries the `steps` flag.
- Locks: `Wasp removal service` is hosted in location `services-grid`. `Termite control service` is waived as a `client_fact` with `ref: services/`.

Hosted claim topics and the record each rests on:

- "Pest services offered" (home, location): `services/*.md` (12 service records).
- "Wasp removal service" lock (location): `services/wasps.md`.
- "Satisfaction guarantee" (home, location only): `facts/trust.yaml#guarantees` ("100% service commitment"). The brief limits it to the record's words. On service stems the same text is waived because the rodent card adds a "Follow-up visits" sub-point.
- "Licensed and insured technicians": `facts/trust.yaml#licences`, `#insurance`.
- "Inspection before treatment": `facts/trust.yaml#pricing_stance` (onsite inspection).
- "Free rodent control estimates", "Free estimates", "Free ant control estimates", "Free bed bug quotes", "Free consultation or quote", "Free mosquito control quotes", "Free consultation or estimate", "Free quote": `facts/trust.yaml#pricing_stance`.
- "Booking pest control service", "Booking an ant inspection", "Booking a bed bug inspection", "How booking works", "Calling a mouse exterminator": office phone from `locations/<office>/info.md`, first visit from `facts/trust.yaml#pricing_stance`.
- Service-area topics ("... service area around Buffalo", 10 texts across home, location and service-location): `locations/<office>/geo-areas.md` and `locations/<office>/info.md`. On home, all three offices' records.
- "Rodent control overview for Buffalo", "Wasp, hornet and yellow jacket control overview": `services/rodents.md`, `services/wasps.md`.
- "Honeybee colony removal from buildings": `services/bees.md`. The brief says the section must not state which removal option the business uses.

Waived claim topics: 52 unique texts on the service stems (53 waivers with the tick fit waiver) and 7 on home and location. Each waiver names the record gap: no records for reviews, ownership, years, plans, commercial service, response times, hours, discreet visits, follow-up, product safety, discounts, contracts, eco treatment or termites, plus the shared-text sub-point claims ("Other pests treated" carries the wasp card's "Termites" sub-point and the mosquito card's "Pests not treated"). Full list in `_wireframe-notes.md` §Omission Waivers.

Neutral topics hosted with a guard in the brief, because they describe how professional work goes or how a pest behaves rather than what the business does: process topics, "Heat versus chemical bed bug treatment", the treatment-method topics, the property-type topics and the cost-factor topics. Their briefs forbid stating the business's methods, products, property types served or prices.

## Handoff Notes

- Next consumer: content writing reads `W/wireframes/briefs/`.
- Page briefs for pests with no topic in a section (for example `/fleas` in `local-conditions`) carry that section with `required_topics: []` and `word_ceiling: null`.
- `/flies`, `/ticks` and their Buffalo pages are facts-only (unread). Their sections carry no card topics.
- Several commonly ranked subjects are waived only for lack of a record: reviews, ownership and years, protection plans, commercial service, same-day response and hours. If the client confirms any of them, add the record under `/.spec/shared/business/` and rerun finalize. This brings the topic back without rerunning the units.

<!-- cards-added-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r2-bb-g1-1.md -->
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

One read-card unit written. Call `sections` from 9 usable digests (usable_page1 4). 20 topics, no locks in the unit input. Business-fact subjects (plans, commercial, other pests, pet-friendly, same-day, guarantee, ownership, office) are separate topics with neutral briefs.

<!-- finalize-rerun: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-finalize-rerun.md -->
---
skill: arch-create-wireframe
result: DONE
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
  - finalize/section-traceability
  - finalize/wireframe-merge
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/home.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-area.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service-location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_section-source-map/service.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/_wireframe-notes.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/home/index.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/location/locations/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/alden.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/amherst.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/cheektowaga.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/clarence.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/depew.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/east-aurora.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/eden.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/hamburg.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kaisertown.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/kenmore.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lackawanna.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/lancaster.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/north-buffalo.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/orchard-park.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/west-seneca.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-area/locations/buffalo-ny/williamsville.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ants/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bed-bugs/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/bees/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/fleas/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/flies/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mice/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/mosquitoes/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rats/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/rodents/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/ticks/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/wasps/buffalo-ny.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ants.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bed-bugs.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/bees.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/cockroaches.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/fleas.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/flies.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mice.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/mosquitoes.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rats.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/rodents.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/ticks.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/wasps.yaml
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/home.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/location.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-area.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service-location.md
  - /.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/service.md
---

# arch-create-wireframe finalize rerun: buffalo

## Summary

Route `finalize`, scope LOCAL (PLB), script route `local`. This rerun adds the new cockroach read (`buffalo-new-york-united-states--cockroach-exterminator`, usable_page1 4) and its two pages, `/cockroaches` and `/cockroaches/buffalo-ny`. Route facts now hold 42 routes. Pooled 11 cards (238 topics, 20 new, all from the cockroach card; the other 10 cards are unchanged). 0 borrow candidates and 0 punished topics. Updated the `service` and `service-location` sidecars. The other 3 sidecars are unchanged. Assembly wrote 2 new page briefs and changed no existing page brief. The traceability gate passed with no reports. `_wireframe-notes.md` updated.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize maps to the three ordered finalize subroutines."
```

## Deliverables Created

- `E/topic-map.yaml`, `E/counts.yaml` (rewritten by script)
- `W/_section-source-map/service.yaml`, `W/_section-source-map/service-location.yaml` (cockroach routes, topics and waivers added)
- `W/wireframes/briefs/service/cockroaches.yaml`, `W/wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml` (new)
- `W/wireframes/service.md`, `W/wireframes/service-location.md`, `W/wireframes/briefs/service.yaml`, `W/wireframes/briefs/service-location.yaml` (re-rendered by assembly)
- `W/_wireframe-notes.md`

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 238 topics from 11 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts (exit 0)

```
COUNTS 238 topics over 11 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No `BORROW_CANDIDATE` lines. Every sidecar keeps `borrowed_bans: []`. No sidecar has `punished_bans`, because `E/counts.yaml` marks no topic punished.

### assemble-wireframes.ts (exit 0)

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

### verify-section-traceability.ts --json (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

`traceability_status: PASS`. No `TRUST_FACT_GAP` reports.

### run-verification-gates.ts

```
Gate "section-traceability" passed
executed: section-traceability
```

A second run executed no further gates.

## Decisions

Stems:

- No new stem and no split. `/cockroaches` joins `service` and `/cockroaches/buffalo-ny` joins `service-location`. The cockroach card's subjects fit the existing section shape.
- Blocks stay `table` and `faq` on both stems.

Cockroach topics hosted (same section on both stems):

- `service-intro`: "Cockroach control in Buffalo overview". Claim rests on `services/cockroaches.md` (service offered) and `locations/buffalo-ny/info.md` (Buffalo office).
- `pest-types`: "Cockroach species and behavior".
- `infestation-signs`: "Signs of a cockroach problem".
- `pest-habits`: "Common cockroach entry points".
- `local-conditions`: "Local climate and seasonal pest activity".
- `diy-vs-professional`: "DIY roach killers compared".
- `process-steps`: "Preparing a home for cockroach treatment", "How cockroach treatment works". The second is a neutral process topic, hosted like "Bed bug treatment process" and "Mouse removal process", whose follow-up steps were already hosted. The section brief keeps the onsite inspection and customized plan (`facts/trust.yaml#pricing_stance`) as the only steps stated as the business's own.
- `cta-banner`: "Contact and next step". Claim rests on the office phone in `locations/<office>/info.md` and the free estimate after an onsite inspection in `facts/trust.yaml#pricing_stance`.
- `local-area` (service-location only): "Local office and service area". Claim rests on `locations/<office>/geo-areas.md` and `locations/<office>/info.md`.

Cockroach topics waived, each naming the missing record:

- "Common cockroach questions": sub-point "How soon a visit can happen" is a response-time claim. No record holds response times. The ant and mouse FAQ topics stay hosted because their sub-points can be answered in general terms.
- "Ongoing protection plans versus one-time treatment": no plan record.
- "Commercial cockroach control by facility type": no property-type record.
- "Other pests treated alongside cockroaches": sub-point "Termites". No termite record.
- "Pet-friendly treatment": no product or method record.
- "Reasons to choose the provider": sub-points "Speed of response" and "Local knowledge". No record states either.
- "Company ownership and history": no ownership or years record.
- "Local office and service area" (service hub only): the hub has no office, same as the other service-area topics.
- "Same-day service", "Customer reviews" and "Satisfaction guarantee" share text with topics already waived. The "Satisfaction guarantee" reason now also names the cockroach sub-points "What happens if roaches return" and "Terms of any guarantee".

## Handoff Notes

- Next consumer: content writing reads `W/wireframes/briefs/`. The two cockroach page briefs are new. No other page brief changed.
- The cockroach pages have no `faq` content and no trust topics from their own card, because those topics carry claims with no record. Adding records under `/.spec/shared/business/` for response times, plans, property types, reviews or ownership, then rerunning finalize, brings them back without rerunning the unit.
