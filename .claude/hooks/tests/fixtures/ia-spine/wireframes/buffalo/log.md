<!-- prep: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-prep.md -->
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
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/manifest-20261124T153614.377-7687e4ae.json
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/digests.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/reads.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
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

Route `prep` ran `prep/plan-units` end to end. Every script exited 0. Prep wrote route facts for 40 pages, 10 read units, the manifest and two batch assignments. The prep gate passed with no findings.

coverage: complete

```yaml
execution_log_entry:
  chosen_plan: ["prep/plan-units"]
  rationale: "Handoff route prep lists prep/plan-units."
```

## Deliverables Created

- `E/parse-list.yaml`, `E/content-parsing-tasks.json`: 10 reads, 82 references, 58 pages
- `E/digests.yaml`, `E/reads.yaml`, `E/counts.yaml`: 58 pages, 53 usable
- `E/route-facts.yaml`: 40 pages
- `E/units/<read>.yaml`: 10 unit inputs
- `context/architecture/buffalo/unit-specs/manifest.yaml`: 10 `read-card` rows
- `context/architecture/buffalo/unit-specs/_batch-assignments.yaml`: batch 1 (8 units), batch 2 (2 units)

`E` = `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/`.

## Script Lines

### build-parse-list.ts (exit 0)

```
OMITTED buffalo-new-york-united-states--mouse-exterminator-near-me position 20 https://ecoservepest.com/services/rodent-control
PARSE_LIST 10 reads, 82 references, 58 pages: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

### dataforseo content-parsing (exit 0)

```
manifest: manifest-20261124T153614.377-7687e4ae.json
answered: 0, reused: 58, spent: 0, cost_state: exact
EXIT=0
```

### build-digests.ts (exit 0)

```
THIN buffalo-new-york-united-states--bed-bug-exterminator 2 usable page-1 pages, below 3
DIGESTS 58 pages, 53 usable: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

The `THIN` line is a note for the unit model. It does not stop prep.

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

`READ_NOTE` lines are notes for the unit model, not residue.

### batch-lane.ts fit (exit 0)

```
batch=1 pages=2 size=34679
batch=2 pages=2 size=31151
```

### check-prep.ts (exit 0)

```
PREP_OK 40 pages
```

### run-verification-gates.ts (exit 0)

```
[tamdoma][INFO][verification-gate-pass] Gate "prep-evidence" passed gateId=prep-evidence skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 31769679-8451-442b-9e12-1ec8f23d8c71/1795534543934; executed: prep-evidence
```

`prep-evidence` is the only gate bound to route `prep`, so the set is complete.

## Decisions

- Paths were passed project-root relative (handoff paths with the leading `/` removed). `<specs>` = `.spec/workspaces/website/context/architecture/buffalo/unit-specs`, from `unit_execution.manifest_path_pattern`. `<max>` = 1.00 from `arch-research-keywords/data/settings.yaml`.
- No evidence file was written by hand.

## Handoff Notes

- Next phase `wireframing` runs `arch-template-build-batch` over 10 `read-card` units in 2 batches.
- The bed-bug read is thin (2 usable page-1 pages). Its unit model weighs that in its `call`.
- 20 pages are facts-only: 4 unread (`/flies`, `/ticks` and their Buffalo pages) and 16 geo pages (`no_read`).
- `/locations/buffalo-ny` lock "Termite control service" is not offered by the business records.
- No `DISCLOSURE_TEXT_MISSING` or `OVERRIDE_STALE` findings.

<!-- cards-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--ant-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--ant-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bed-bug-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bed-bug-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--bee-removal-near-me
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--bee-removal-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--flea-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--flea-exterminator.yaml]
  - unit_id: buffalo-new-york-united-states--mosquito-control-near-me
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mosquito-control-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--mouse-exterminator-near-me
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--mouse-exterminator-near-me.yaml]
  - unit_id: buffalo-new-york-united-states--pest-control
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--pest-control.yaml]
  - unit_id: buffalo-new-york-united-states--rat-exterminator
    result: done
    outputs: [.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--rat-exterminator.yaml]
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

# Batch b1 topic cards

Eight read-card units written, all with `call.use: sections`. Bed bug (usable_page1 2) and flea (usable_page1 3) reads were kept on sections because their digests agree on clear subjects. The pest-control card holds one topic per lock, using the exact keys "Termite control service" and "Wasp removal service". Business-fact subjects (guarantee, pricing, hours, ownership, property types, follow-up, discounts, service area) are separate topics with neutral briefs.

<!-- cards-2: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r1-b2.md -->
---
skill: arch-template-build-batch
result: DONE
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
---

# wireframe-cards-r1-b2

Batch b2 wrote two topic cards, both with call `sections`.

- rodent-exterminator: 4 usable page-1 results, 6 digests, 25 topics, no locks.
- wasp-exterminator: 3 usable page-1 results, 5 digests, 22 topics, no locks. One digest was a general pest page. Its off-subject headings are grouped into business-claim topics (other pests treated, properties served, protection plans).

Business-fact subjects (estimates, guarantee, licensing, hours, response time, follow-up, property types, team) are separate topics with neutral briefs.

<!-- finalize: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-finalize.md -->
---
skill: arch-create-wireframe
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - finalize/pool-stems
  - definition/section-skeleton
  - finalize/section-traceability
  - finalize/wireframe-merge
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

Route `finalize` ran `finalize/pool-stems`, `finalize/section-traceability` and `finalize/wireframe-merge`. `definition/section-skeleton` built the `service-area` stem, whose 16 geo pages have no read. Every script exited 0. Five sidecars cover all 40 route-facts routes. Assembly wrote 5 stem lists, 5 stem briefs and 40 page briefs. The traceability gate passed with no details and no reports.

coverage: complete

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize; the objective names sidecars, assembly and the traceability gate."
```

## Deliverables Created

`E` = `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/`, `W` = `.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/`.

- `E/topic-map.yaml`, `E/counts.yaml`: 203 topics from 10 cards
- `W/_section-source-map/{home,location,service,service-location,service-area}.yaml`: one sidecar per stem
- `W/wireframes/<stem>.md` and `W/wireframes/briefs/<stem>.yaml`: 5 stems
- `W/wireframes/briefs/<stem>/<route-key>.yaml`: 40 page briefs
- `W/_wireframe-notes.md`

| Stem | Template | Routes | Sections |
|---|---|---|---|
| home | HOME | 1 | 7 |
| location | LOCATION | 1 | 8 |
| service | SERVICE | 11 | 19 |
| service-location | SERVICE-LOCATION | 11 | 20 |
| service-area | SERVICE-AREA | 16 | 5 |

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 203 topics from 10 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts (exit 0)

```
COUNTS 203 topics over 10 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

`counts.yaml` marks no topic `punished` and none `not_offered`. 176 rows are `inconclusive` because no read has 5 usable pages on both sides.

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No `BORROW_CANDIDATE` lines, so every sidecar has `borrowed_bans: []`. No punished rows exist, so no sidecar has `punished_bans`.

### assemble-wireframes.ts (exit 0)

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

### verify-section-traceability.ts --json (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` reports: `facts/trust.yaml` holds licences, insurance, guarantees and pricing_stance.

### run-verification-gates.ts (exit 0)

```
[tamdoma][INFO][verification-gate-pass] Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt cdd8feb0-7255-4f48-85c7-ea46ba051673/1795535093817; executed: section-traceability
```

`section-traceability` is the only gate bound to route `finalize`, so the set is complete.

## Decisions

### Records read

Read whole: `facts/trust.yaml`, `facts/gbp-profiles.yaml`, `facts/market.yaml`, `services/*.md` (12 files), `locations/{buffalo-ny,niagara-falls-ny,sanborn-ny}/info.md` and `geo-areas.md`. `facts/local.md` (4,047 lines) was read in parts: lines 1-1009 of the frontmatter and the full body (lines 3700-4047). The body holds the statement of all 260 frontmatter entries one to one. The remaining frontmatter lines (1010-3700) were checked by search only, for pest or business facts. `local.md` holds outside facts about places, none about the business, so no hosted claim rests on it. `voc/` and `brand/` do not exist.

The records are thin. They state the 12 service names, three office addresses and phones, the served places per office, GBP categories, a licensed and insured operator, a "100% service commitment" and a free estimate with a customized treatment plan after an onsite inspection. They state no owner, years in business, staff, hours, response times, plans, discounts, guarantee terms, property types, follow-up visits or treatment methods.

### Hosted claim topics and their records

- `Service area around Buffalo` (home, location): `locations/buffalo-ny/geo-areas.md` and the other offices' `geo-areas.md`. Its sub-point "Buffalo and surrounding communities" matches the listed places.
- `Service area` (rodent, wasp reads; service and service-location): `locations/buffalo-ny/geo-areas.md` lists Buffalo neighbourhoods (Kaisertown, North Buffalo) and suburbs and towns.
- `Scheduling service` (pest-control, mosquito reads), `Booking ant service`, `How booking works`, `Calling a mouse exterminator`, `Contacting a rat exterminator`: office phones in `locations/*/info.md` and `facts/gbp-profiles.yaml`. The "what happens after booking/next" sub-points rest on `facts/trust.yaml#pricing_stance` (onsite inspection, then a free estimate with a customized treatment plan).
- `Free estimates`, `Free estimates and pricing`, `Free quotes`: `facts/trust.yaml#pricing_stance`. The sub-points "estimate/quote cost", "price explained before work" and "what the estimate/quote covers" match a free estimate with a customized plan after an onsite inspection.
- `Other pests treated` (ant, bee, mosquito, mouse, wasp reads): `services/*.md`, 12 services. Mosquito's "Pests not treated" rests on the same folder having no termite record (the lock is not offered).
- Lock `Wasp removal service` (location, hosted in `services-grid`): `services/wasps.md` and the Buffalo office GBP secondary category in `facts/gbp-profiles.yaml`.
- Service overviews that name a treated pest (`What bed bug treatment involves`, `Mosquito control in Buffalo overview`, `Rodent control overview`, `Wasp and hornet control overview`, `Pest control in Buffalo overview`): `services/<pest>.md` and the GBP primary category. `Rodent control overview`'s "Mice and rats both covered" rests on `services/mice.md`, `rats.md` and `rodents.md`.
- Client-fact sections: `trust-signals` cites `facts/trust.yaml#licences` (the brief also uses `insurance`, `guarantees` and `pricing_stance` as stated). `services-grid` cites `services/`. `location-details` cites `locations/buffalo-ny/info.md`. `local-area` and the location `service-area-map` cite `locations/buffalo-ny/geo-areas.md`.

### Waived claim topics

Every waiver names the missing record in the sidecar and in `_wireframe-notes.md`. Groups:

- Ownership or years (`Ownership and years in business`, `Local ownership`, `Local ownership and office`, `Local company and office`): no ownership record.
- Guarantee terms (`Satisfaction guarantee`, `Satisfaction guarantee and warranty`): `trust.yaml#guarantees` states "100% service commitment" with no terms.
- Technicians and team (`Technician experience and credentials`, `Technician expertise`, `Provider credentials and approach`, `Licensed and insured technicians`, `Local team and credentials`, `Local team`, `Experience and local team`, `Local office and team`, `Provider reliability and results`): the operator licence and insurance back no claim about technicians.
- Property types (`Property types served`, `Commercial pest control`, `Commercial and HOA service`, residential and commercial variants, and the overviews `What ant control in Buffalo involves` and `Mouse control in Buffalo overview` for their property-type sub-points).
- Hours and response (`Response time`, `Response time and hours`, `Response time and live contact`, `Service hours`, `Service hours and response time`, `Urgent and same-day service`, `Emergency rodent removal`, `How to get in touch` ("When calls are answered"), `Office location and hours` ("Office hours")).
- Process topics stated as this business's practice: every `* process`, `Treating the nest at the source`, `Honeybee colony removal`, `How mosquito treatment works`, `What a wasp control job includes`, `Inspection before treatment`, `Exclusion included in the treatment plan`, `Rat control in Buffalo overview`. Each names the unbacked sub-point (sealing, exclusion, cleanup, follow-up, barrier spray, comb removal, prevention advice).
- Follow-up and frequency (`Follow-up visits`, `Results and how long treatment lasts`, `Tick control` ("Treatment frequency"), `Pest control FAQ` and `Mosquito control FAQ` ("How often service/treatment is needed")).
- Pricing drivers, plans, contracts, discounts (all `* cost*` topics with "What drives the price", every plan topic, `No long-term contracts`, `Discounts and offers`, `One-time event treatments`).
- Product and method safety (all 7 safety topics), `Natural treatment options`, `Rain and treatment`, `Discreet service`, `Bee removal FAQ` ("relocated or removed"), `Termite treatment availability`, `Customer reviews` (no review record).
- `Service area around Buffalo` on service and service-location: the ant read's sub-point "Erie County coverage" is wider than the 16 listed places. The text is shared across reads, so the whole topic is waived on both stems. `local-area` (city pages) and `service-area-map` (hubs, through the `Service area` topic) still cover served places.

### Neutral topics hosted

Pest identification, signs, risks, causes, nesting, seasons, when to call, DIY versus professional, prevention, visit preparation and the remaining FAQs are educational. They assert nothing about the business. `Heat versus chemical treatment`, `Flea treatment methods` and `Yard service versus municipal spraying` are hosted as general method comparisons in `treatment-methods`. They do not say what this business uses.

### Structure

- Stems follow route facts, with no split stems. `service` and `service-location` share one section set. `service-location` adds `location-details` and `local-area` and drops `service-area-map`. The hub pages have no office, so they cannot cite a `locations/` record.
- `Local Buffalo area content` (bed-bug read) is hosted in `local-area` on service-location and waived on service, because hub pages have no place of their own.
- `service-area` follows `definition/section-skeleton`: `hero`, `local-area` (client fact), `services-grid`, `trust-signals` and `cta-banner`, all tier `default` apart from `local-area`.
- Section tiers come from `counts.yaml` for each section's first hosted topic. Waiver tiers are `consensus` when any read on the stem holds the topic on most winning pages, else `rare`.
- Blocks: `faq` and `table` on service and service-location. The FAQ topics' pages carry the `question` flag. The species and DIY comparison topics' pages carry the `table` flag. No digest carries `steps`. Home, location and service-area list no block.
- 13 custom section ids, listed with reasons under Custom Patterns in `_wireframe-notes.md`.
- Paths were passed project-root relative. The sidecar and notes YAML was rendered by temporary helpers under `.temp/wireframe/` from the model's decisions. Those helpers checked hosted-or-waived coverage before writing and were deleted after the run. No brief or stem list was written by hand.

## Handoff Notes

- About half of the distinct card topics are waived for missing business records (service stem: 78 hosted, 73 waived; home: 6 hosted, 8 waived). Adding records for owner and years, hours, response time, guarantee terms, plans, property types served, treatment methods and reviews (through `admin-add-business-records`), then rerunning finalize, would restore those topics.
- The kept lock `Wasp removal service` on `/locations/buffalo-ny` carries the card sub-point "Removal approach". Lock hosting is mandatory, and `services/wasps.md` backs only that wasp removal is offered. The writer should keep the removal approach general.
- 20 pages are facts-only: `/flies`, `/ticks` and their Buffalo pages (unread) and the 16 geo pages (no_read).
- Bed-bug read is thin (2 usable page-1 pages).

<!-- cards-added-1: .spec/workspaces/website/logs/architecture/arch-template-build-batch/2026-11-24-wireframe-cards-r2-bb-g1-1.md -->
---
skill: arch-template-build-batch
result: DONE
coverage: complete
units:
  - unit_id: buffalo-new-york-united-states--cockroach-exterminator
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
    findings: []
inventory:
  - /.spec/workspaces/website/deliverables/architecture/evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml
local_plans:
  - patterns/topic-card
---

# Batch bb-g1-1

One read-card unit. The cockroach exterminator read got `call.use: sections`, based on 9 usable digests and a usable page-1 count of 4. The card has 20 topics. The unit has no locks.

<!-- finalize-rerun: .spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-11-24-buffalo-finalize-rerun.md -->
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
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/counts.yaml
  - .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service-location/cockroaches/buffalo-ny.yaml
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
  - .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/wireframes/briefs/service/cockroaches.yaml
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

# arch-create-wireframe finalize rerun: buffalo

## Summary

Route `finalize` reran `finalize/pool-stems`, `finalize/section-traceability` and `finalize/wireframe-merge` after the cockroach read was carded. Route facts now hold 42 routes, adding `/cockroaches` and `/cockroaches/buffalo-ny`. The only card change since the last finalize is the new cockroach card (20 topics). Every script exited 0. The `service` and `service-location` sidecars were updated. `home`, `location` and `service-area` sidecars are unchanged. Assembly wrote 5 stem lists, 5 stem briefs and 42 page briefs. The traceability gate passed with no details and no reports.

```yaml
execution_log_entry:
  chosen_plan: ["finalize/pool-stems", "finalize/section-traceability", "finalize/wireframe-merge"]
  rationale: "Handoff route finalize; the objective names sidecars, assembly and the traceability gate."
```

## Deliverables Created

`E` = `.spec/workspaces/website/deliverables/architecture/evidence/buffalo/`, `W` = `.spec/workspaces/website/deliverables/architecture/wireframes/buffalo/`.

- `E/topic-map.yaml`, `E/counts.yaml`: 223 topics from 11 cards
- `W/_section-source-map/service.yaml`, `W/_section-source-map/service-location.yaml`: updated
- `W/wireframes/<stem>.md`, `W/wireframes/briefs/<stem>.yaml`: 5 stems, re-rendered
- `W/wireframes/briefs/<stem>/<route-key>.yaml`: 42 page briefs, 2 new, 22 changed
- `W/_wireframe-notes.md`: updated (stems, evidence, omission waivers)

| Stem | Template | Routes | Sections |
|---|---|---|---|
| home | HOME | 1 | 7 |
| location | LOCATION | 1 | 8 |
| service | SERVICE | 12 | 19 |
| service-location | SERVICE-LOCATION | 12 | 20 |
| service-area | SERVICE-AREA | 16 | 5 |

## Script Lines

### pool-cards.ts (exit 0)

```
TOPIC_MAP 223 topics from 11 cards: .spec/workspaces/website/deliverables/architecture/evidence/buffalo/topic-map.yaml
```

### count-topics.ts (exit 0)

```
COUNTS 223 topics over 11 reads: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

`counts.yaml` marks no topic `punished` and none `not_offered`. Diffed against the previous run, only the cockroach read's rows were added.

### borrow-candidates.ts (exit 0)

```
BORROW_CANDIDATES 0: .spec/workspaces/website/deliverables/architecture/evidence/buffalo
```

No `BORROW_CANDIDATE` lines, so every sidecar keeps `borrowed_bans: []`. No punished rows, so no sidecar has `punished_bans`.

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
CHANGED /ants/buffalo-ny
CHANGED /bed-bugs/buffalo-ny
CHANGED /bees/buffalo-ny
NEW /cockroaches/buffalo-ny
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
NEW /cockroaches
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

The 22 `CHANGED` service and service-location pages changed because `services-grid` moved to a `client_fact` source (see Decisions).

### verify-section-traceability.ts --json (exit 0)

```
{"verdict":"PASS","codes":[],"details":[],"reports":[]}
```

traceability_status: PASS. No `TRUST_FACT_GAP` reports.

### run-verification-gates.ts (exit 0)

```
[tamdoma][INFO][verification-gate-pass] Gate "section-traceability" passed gateId=section-traceability skill=arch-create-wireframe
run-verification-gates: arch-create-wireframe gates recorded for attempt 085b2ab6-2dae-4b87-a733-ebada7693f29/1795535825100; executed: section-traceability
```

`section-traceability` is the only gate bound to route `finalize`, so the set is complete.

## Decisions

### Records read

Read whole: `facts/trust.yaml`, `facts/gbp-profiles.yaml`, `facts/market.yaml`, `services/*.md` (12 files), `locations/{buffalo-ny,niagara-falls-ny,sanborn-ny}/info.md` and `geo-areas.md`. No record changed since the previous finalize. `facts/local.md` (4,047 lines, outside facts about places) was not reread this run. The previous finalize log records that it holds no fact about the business, and no hosted claim rests on it. `voc/` and `brand/` do not exist.

### Scope of the rerun

The four non-cockroach stems and every non-cockroach topic keep their previous decisions. The `service` and `service-location` sidecars were changed only by adding the two cockroach routes, hosting or waiving the 20 cockroach topics, and the `Other pests treated` change below.

### Cockroach topics hosted (both stems)

- `Cockroach control in Buffalo overview` in `service-intro`. Claim: the business treats cockroaches, backed by `services/cockroaches.md`. Its sub-point "Who typically needs cockroach control in the Buffalo area" describes searchers, not property types the business serves, so it is kept.
- `Cockroach species, biology and health risks` in `pest-identification`, `Signs of a cockroach problem` in `pest-signs`, `Common cockroach entry points in homes` in `pest-causes`, `Local climate, seasons and cockroach activity` in `pest-season`, `DIY cockroach killers compared` in `diy-vs-professional`, `Preparing a home for cockroach treatment` in `visit-prep`. All educational, no business claim.
- `Local office and service area` in `service-area-map` (service) and `local-area` (service-location). Claim: office address and served towns, backed by `locations/buffalo-ny/info.md` and `locations/buffalo-ny/geo-areas.md`.
- `Contact to book cockroach treatment` in `cta-banner`. Claim: phone contact, backed by `locations/*/info.md` and `facts/gbp-profiles.yaml`. "What to have ready when calling" is neutral.

### Cockroach topics waived (both stems)

- `How professional cockroach treatment works`: "baits and targeted applications" and "Monitoring results over time" state this business's process. No record.
- `Pet-friendly cockroach treatment`: claims product safety. No record of products or methods.
- `Ongoing protection plans and one-time service`: no plan record.
- `Same-day service`: no hours or response-time record.
- `Commercial cockroach control by property type`: no property-type record.
- `Reasons to choose a cockroach control provider`: "Experience with cockroach infestations" has no record.
- `Company ownership and history`: no ownership or years record.
- `Cockroach control FAQs`: "Whether treatment is safe for the household" is a product safety claim with no record.
- `Satisfaction guarantee` and `Customer reviews`: the same texts were already waived on both stems (no guarantee terms, no review record).

### Other pests treated

The cockroach card's `Other pests treated` lists "Termites" as a sub-point. No termite record exists and the termite lock is not offered. Topic hosting is by exact text per stem and the text is shared with the ant, bee, mosquito, mouse and wasp reads, so the topic is waived whole on both stems (tier `consensus`, from the mosquito read's 4/5). `services-grid` now rests on `client_fact` `services/`, as on home and location, and keeps the brief "names no pest outside them".

### Structure

No new section ids, no split stems, blocks unchanged (`faq`, `table`). Section tiers are unchanged because no section's first hosted topic changed, apart from `services-grid`. Sidecar edits and the notes update were made by temporary helpers under `.temp/wireframe/` from these decisions and deleted after the run. No brief or stem list was written by hand.

## Handoff Notes

- Cockroach pages have no FAQ topic and no process topic. Adding records for treatment methods and product safety (through `admin-add-business-records`) and rerunning finalize would restore them.
- All service pages lost the card sub-points of `Other pests treated`. `services-grid` still lists the offered services from `services/`. Rerunning the cockroach topic-card unit without the "Termites" sub-point would let the topic be hosted again.
- 20 pages remain facts-only: `/flies`, `/ticks` and their Buffalo pages (unread) and the 16 geo pages (no_read).
